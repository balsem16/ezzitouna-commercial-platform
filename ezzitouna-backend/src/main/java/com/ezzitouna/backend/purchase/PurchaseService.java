package com.ezzitouna.backend.purchase;

import com.ezzitouna.backend.ai.StockInsightService;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.service.StockMovementService;
import com.ezzitouna.backend.stockalert.StockAlertRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Fournisseurs et bons d'achat.
 *
 * Cycle d'un bon : BROUILLON -> ENVOYE -> RECU.
 * À la réception, chaque ligne crée un mouvement de stock « Entrée »
 * (le stock du produit augmente et l'historique garde la trace du bon).
 *
 * Suggestions : besoin calculé par l'IA de stock (vitesse de vente sur
 * 30 jours + 20 % de sécurité), moins ce qui est déjà commandé et pas
 * encore reçu, plus les clients qui attendent un produit en rupture.
 */
@Service
public class PurchaseService {

    public static final List<String> STATUSES = List.of("BROUILLON", "ENVOYE", "RECU", "ANNULE");

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]+\\.[^@\\s]{2,}$");
    private static final int MAX_LINES = 100;
    private static final int MAX_QTY = 100_000;

    private final SupplierRepository suppliers;
    private final PurchaseOrderRepository orders;
    private final ProductRepository products;
    private final StockMovementService stockMovementService;
    private final StockInsightService stockInsightService;
    private final StockAlertRepository stockAlerts;
    private final NotificationService notificationService;

    public PurchaseService(SupplierRepository suppliers, PurchaseOrderRepository orders, ProductRepository products,
                           StockMovementService stockMovementService, StockInsightService stockInsightService,
                           StockAlertRepository stockAlerts, NotificationService notificationService) {
        this.suppliers = suppliers;
        this.orders = orders;
        this.products = products;
        this.stockMovementService = stockMovementService;
        this.stockInsightService = stockInsightService;
        this.stockAlerts = stockAlerts;
        this.notificationService = notificationService;
    }


    // =====================================================
    // FOURNISSEURS
    // =====================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> suppliers() {

        Map<Long, long[]> stats = new HashMap<>(); // [nb bons, nb reçus]
        Map<Long, Double> spent = new HashMap<>();
        for (PurchaseOrder po : orders.findAllWithLines()) {
            long[] s = stats.computeIfAbsent(po.getSupplier().getId(), k -> new long[2]);
            s[0]++;
            if ("RECU".equals(po.getStatus())) {
                s[1]++;
                spent.merge(po.getSupplier().getId(), total(po, true), Double::sum);
            }
        }

        List<Map<String, Object>> out = new ArrayList<>();
        for (Supplier s : suppliers.findAllByOrderByNameAsc()) {
            Map<String, Object> v = supplierView(s);
            long[] st = stats.getOrDefault(s.getId(), new long[2]);
            v.put("orderCount", st[0]);
            v.put("receivedCount", st[1]);
            v.put("totalSpent", round(spent.getOrDefault(s.getId(), 0.0)));
            out.add(v);
        }
        return out;
    }

    @Transactional
    public Map<String, Object> saveSupplier(Long id, Map<String, Object> body) {

        Supplier s = id == null ? new Supplier()
                : suppliers.findById(id).orElseThrow(() -> notFound("Fournisseur introuvable."));

        String name = text(body.get("name"), 120);
        if (name == null) throw bad("Le nom du fournisseur est obligatoire.");
        if ((id == null || !name.equalsIgnoreCase(s.getName())) && suppliers.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un fournisseur porte déjà ce nom.");
        }

        String email = text(body.get("email"), 120);
        if (email != null && !EMAIL.matcher(email).matches()) throw bad("Adresse email du fournisseur invalide.");

        String phone = text(body.get("phone"), 30);
        if (phone != null && !phone.matches("^[+0-9 ().-]{6,30}$")) throw bad("Numéro de téléphone invalide.");

        Integer lead = integer(body.get("leadTimeDays"));
        if (lead != null && (lead < 0 || lead > 180)) throw bad("Le délai de livraison doit être entre 0 et 180 jours.");

        s.setName(name);
        s.setContactName(text(body.get("contactName"), 120));
        s.setPhone(phone);
        s.setEmail(email == null ? null : email.toLowerCase(Locale.ROOT));
        s.setAddress(text(body.get("address"), 255));
        s.setLeadTimeDays(lead);
        s.setNotes(text(body.get("notes"), 1000));
        if (body.containsKey("active")) s.setActive(!Boolean.FALSE.equals(body.get("active")));

        return supplierView(suppliers.save(s));
    }

    @Transactional
    public void deleteSupplier(Long id) {
        Supplier s = suppliers.findById(id).orElseThrow(() -> notFound("Fournisseur introuvable."));
        if (orders.countBySupplierId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ce fournisseur a des bons d'achat : désactivez-le plutôt que de le supprimer.");
        }
        suppliers.delete(s);
    }


    // =====================================================
    // BONS D'ACHAT
    // =====================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> orders() {
        return orders.findAllWithLines().stream().map(this::orderView).toList();
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        PurchaseOrder po = new PurchaseOrder();
        po.setReference(nextReference());
        po.setCreatedBy(currentUser());
        fill(po, body);
        return orderView(orders.save(po));
    }

    @Transactional
    public Map<String, Object> update(Long id, Map<String, Object> body) {
        PurchaseOrder po = find(id);
        if (!"BROUILLON".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seul un brouillon peut être modifié.");
        }
        fill(po, body);
        return orderView(orders.save(po));
    }

    @Transactional
    public Map<String, Object> send(Long id) {
        PurchaseOrder po = find(id);
        if (!"BROUILLON".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce bon a déjà été envoyé.");
        }
        po.setStatus("ENVOYE");
        po.setSentAt(LocalDateTime.now());
        return orderView(orders.save(po));
    }

    /**
     * Réception : body = { lines: [ { id, receivedQuantity } ] }.
     * Une ligne absente est reçue en totalité.
     */
    @Transactional
    public Map<String, Object> receive(Long id, Map<String, Object> body) {

        PurchaseOrder po = find(id);
        if (!"ENVOYE".equals(po.getStatus()) && !"BROUILLON".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce bon est déjà reçu ou annulé.");
        }

        Map<Long, Integer> received = new HashMap<>();
        if (body != null && body.get("lines") instanceof List<?> list) {
            for (Object o : list) {
                if (o instanceof Map<?, ?> m) {
                    Integer lineId = integer(m.get("id"));
                    Integer qty = integer(m.get("receivedQuantity"));
                    if (lineId != null && qty != null) received.put(lineId.longValue(), qty);
                }
            }
        }

        int units = 0;
        String reason = "Réception " + po.getReference() + " (" + po.getSupplier().getName() + ")";

        for (PurchaseOrderLine line : po.getLines()) {
            int qty = received.getOrDefault(line.getId(), line.getQuantity());
            if (qty < 0 || qty > line.getQuantity() * 2 + 100) {
                throw bad("Quantité reçue invalide pour « " + line.getProduct().getName() + " ».");
            }
            line.setReceivedQuantity(qty);
            if (qty > 0) {
                stockMovementService.addMovement(line.getProduct().getId(), "ADDED", qty, reason);
                units += qty;
            }
        }

        po.setStatus("RECU");
        po.setReceivedAt(LocalDateTime.now());
        po.setReceivedBy(currentUser());
        orders.save(po);

        notificationService.notify("PURCHASE_RECEIVED", "Marchandise reçue",
                po.getReference() + " : " + units + " unité" + (units > 1 ? "s" : "") + " ajoutée" + (units > 1 ? "s" : "")
                        + " au stock (" + po.getSupplier().getName() + ")",
                "/achats");

        return orderView(po);
    }

    @Transactional
    public Map<String, Object> cancel(Long id) {
        PurchaseOrder po = find(id);
        if ("RECU".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un bon reçu ne peut plus être annulé.");
        }
        po.setStatus("ANNULE");
        return orderView(orders.save(po));
    }

    @Transactional
    public void delete(Long id) {
        PurchaseOrder po = find(id);
        if (!"BROUILLON".equals(po.getStatus()) && !"ANNULE".equals(po.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seuls les brouillons et les bons annulés peuvent être supprimés.");
        }
        orders.delete(po);
    }


    // =====================================================
    // SUGGESTIONS DE RÉAPPROVISIONNEMENT
    // =====================================================

    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public Map<String, Object> suggestions() {

        Map<Long, Long> incoming = new HashMap<>();
        for (Object[] row : orders.incomingByProduct()) {
            incoming.put((Long) row[0], ((Number) row[1]).longValue());
        }

        Map<Long, Long> waiting = new HashMap<>();
        for (Object[] row : stockAlerts.countPendingByProduct()) {
            waiting.put((Long) row[0], ((Number) row[1]).longValue());
        }

        // Dernier fournisseur et dernier prix d'achat connus par produit
        Map<Long, Object[]> last = new HashMap<>(); // [supplierId, supplierName, unitCost]
        for (PurchaseOrder po : orders.findAllWithLines()) { // du plus récent au plus ancien
            if ("ANNULE".equals(po.getStatus())) continue;
            for (PurchaseOrderLine l : po.getLines()) {
                last.putIfAbsent(l.getProduct().getId(),
                        new Object[]{po.getSupplier().getId(), po.getSupplier().getName(), l.getUnitCost()});
            }
        }

        Map<String, Object> analysis = stockInsightService.analyse();
        List<Map<String, Object>> rows = new ArrayList<>();

        for (Map<String, Object> p : (List<Map<String, Object>>) analysis.get("products")) {

            Long id = ((Number) p.get("id")).longValue();
            int stock = ((Number) p.get("stock")).intValue();
            int need = ((Number) p.get("suggestedReorder")).intValue();
            long in = incoming.getOrDefault(id, 0L);
            long wait = waiting.getOrDefault(id, 0L);
            String status = (String) p.get("status");

            long qty = Math.max(0, need - in);
            if (stock <= 0 && in == 0) qty = Math.max(qty, wait);

            if (qty <= 0) continue;

            List<String> reasons = new ArrayList<>();
            if ("RUPTURE".equals(status)) reasons.add("En rupture");
            else if (p.get("daysOfCover") != null) reasons.add("Stock pour " + p.get("daysOfCover") + " jours");
            if (((Number) p.get("sold30Days")).intValue() > 0) reasons.add(p.get("sold30Days") + " vendus sur 30 jours");
            if (wait > 0) reasons.add(wait + " client" + (wait > 1 ? "s" : "") + " en attente");
            if (in > 0) reasons.add(in + " déjà commandé" + (in > 1 ? "s" : ""));

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("productId", id);
            row.put("productName", p.get("name"));
            row.put("status", status);
            row.put("stock", stock);
            row.put("daysOfCover", p.get("daysOfCover"));
            row.put("ruptureDate", p.get("ruptureDate"));
            row.put("incoming", in);
            row.put("waitingClients", wait);
            row.put("suggestedQuantity", qty);
            row.put("reasons", reasons);
            Object[] l = last.get(id);
            row.put("lastSupplierId", l == null ? null : l[0]);
            row.put("lastSupplierName", l == null ? null : l[1]);
            row.put("lastUnitCost", l == null ? null : l[2]);
            rows.add(row);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("rows", rows);
        out.put("model", analysis.get("model") + ", moins les quantités déjà commandées, plus les clients en attente");
        return out;
    }


    // =====================================================
    // OUTILS
    // =====================================================

    private void fill(PurchaseOrder po, Map<String, Object> body) {

        Integer supplierId = integer(body.get("supplierId"));
        if (supplierId == null) throw bad("Choisissez un fournisseur.");
        Supplier supplier = suppliers.findById(supplierId.longValue())
                .orElseThrow(() -> notFound("Fournisseur introuvable."));
        if (Boolean.FALSE.equals(supplier.getActive()) && (po.getSupplier() == null || !po.getSupplier().getId().equals(supplier.getId()))) {
            throw bad("Ce fournisseur est désactivé.");
        }
        po.setSupplier(supplier);

        Object date = body.get("expectedDate");
        if (date == null || String.valueOf(date).isBlank()) {
            po.setExpectedDate(supplier.getLeadTimeDays() == null ? null : LocalDate.now().plusDays(supplier.getLeadTimeDays()));
        } else {
            try {
                po.setExpectedDate(LocalDate.parse(String.valueOf(date).substring(0, Math.min(10, String.valueOf(date).length()))));
            } catch (DateTimeParseException e) {
                throw bad("Date de livraison prévue invalide.");
            }
        }

        po.setNotes(text(body.get("notes"), 1000));

        if (!(body.get("lines") instanceof List<?> rawLines) || rawLines.isEmpty()) {
            throw bad("Ajoutez au moins un produit.");
        }
        if (rawLines.size() > MAX_LINES) throw bad("Un bon est limité à " + MAX_LINES + " lignes.");

        // Un même produit saisi deux fois est regroupé
        Map<Long, PurchaseOrderLine> byProduct = new LinkedHashMap<>();
        for (Object o : rawLines) {
            if (!(o instanceof Map<?, ?> m)) continue;
            Integer productId = integer(m.get("productId"));
            Integer qty = integer(m.get("quantity"));
            Double cost = decimal(m.get("unitCost"));
            if (productId == null) throw bad("Produit manquant sur une ligne.");
            if (qty == null || qty < 1 || qty > MAX_QTY) throw bad("Quantité invalide sur une ligne (1 à " + MAX_QTY + ").");
            if (cost != null && (cost < 0 || cost > 1_000_000)) throw bad("Prix d'achat invalide sur une ligne.");

            Product product = products.findById(productId.longValue())
                    .orElseThrow(() -> notFound("Produit introuvable : " + productId));

            PurchaseOrderLine line = byProduct.get(product.getId());
            if (line == null) {
                line = new PurchaseOrderLine();
                line.setPurchaseOrder(po);
                line.setProduct(product);
                line.setQuantity(qty);
                line.setUnitCost(cost);
                byProduct.put(product.getId(), line);
            } else {
                line.setQuantity(Math.min(MAX_QTY, line.getQuantity() + qty));
                if (cost != null) line.setUnitCost(cost);
            }
        }
        if (byProduct.isEmpty()) throw bad("Ajoutez au moins un produit.");

        po.getLines().clear();
        po.getLines().addAll(byProduct.values());
    }

    private Map<String, Object> orderView(PurchaseOrder po) {

        Map<String, Object> v = new LinkedHashMap<>();
        v.put("id", po.getId());
        v.put("reference", po.getReference());
        v.put("status", po.getStatus());
        v.put("supplierId", po.getSupplier().getId());
        v.put("supplierName", po.getSupplier().getName());
        v.put("supplierEmail", po.getSupplier().getEmail());
        v.put("supplierPhone", po.getSupplier().getPhone());
        v.put("supplierAddress", po.getSupplier().getAddress());
        v.put("expectedDate", po.getExpectedDate() == null ? null : po.getExpectedDate().toString());
        v.put("late", "ENVOYE".equals(po.getStatus()) && po.getExpectedDate() != null && po.getExpectedDate().isBefore(LocalDate.now()));
        v.put("notes", po.getNotes());
        v.put("createdBy", po.getCreatedBy());
        v.put("createdAt", po.getCreatedAt());
        v.put("sentAt", po.getSentAt());
        v.put("receivedAt", po.getReceivedAt());
        v.put("receivedBy", po.getReceivedBy());

        List<Map<String, Object>> lines = new ArrayList<>();
        int units = 0;
        for (PurchaseOrderLine l : po.getLines()) {
            Map<String, Object> lv = new LinkedHashMap<>();
            Product p = l.getProduct();
            lv.put("id", l.getId());
            lv.put("productId", p.getId());
            lv.put("productName", p.getName());
            lv.put("productReference", p.getReference());
            lv.put("currentStock", p.getQuantity());
            lv.put("quantity", l.getQuantity());
            lv.put("unitCost", l.getUnitCost());
            lv.put("receivedQuantity", l.getReceivedQuantity());
            lv.put("lineTotal", l.getUnitCost() == null ? null : round(l.getUnitCost() * l.getQuantity()));
            lines.add(lv);
            units += l.getQuantity();
        }
        v.put("lines", lines);
        v.put("units", units);
        v.put("total", round(total(po, false)));
        v.put("receivedTotal", "RECU".equals(po.getStatus()) ? round(total(po, true)) : null);
        return v;
    }

    private static Map<String, Object> supplierView(Supplier s) {
        Map<String, Object> v = new LinkedHashMap<>();
        v.put("id", s.getId());
        v.put("name", s.getName());
        v.put("contactName", s.getContactName());
        v.put("phone", s.getPhone());
        v.put("email", s.getEmail());
        v.put("address", s.getAddress());
        v.put("leadTimeDays", s.getLeadTimeDays());
        v.put("notes", s.getNotes());
        v.put("active", !Boolean.FALSE.equals(s.getActive()));
        v.put("createdAt", s.getCreatedAt());
        return v;
    }

    private static double total(PurchaseOrder po, boolean received) {
        double t = 0;
        for (PurchaseOrderLine l : po.getLines()) {
            if (l.getUnitCost() == null) continue;
            int q = received && l.getReceivedQuantity() != null ? l.getReceivedQuantity() : l.getQuantity();
            t += l.getUnitCost() * q;
        }
        return t;
    }

    /** BA-261227-001 : préfixe du jour + numéro d'ordre */
    private String nextReference() {
        String prefix = "BA-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "-";
        long n = orders.countByReferenceStartingWith(prefix) + 1;
        String ref = prefix + String.format("%03d", n);
        while (orders.countByReferenceStartingWith(ref) > 0) {
            ref = prefix + String.format("%03d", ++n);
        }
        return ref;
    }

    private PurchaseOrder find(Long id) {
        return orders.findById(id).orElseThrow(() -> notFound("Bon d'achat introuvable."));
    }

    private static String currentUser() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        return a == null || "anonymousUser".equals(a.getPrincipal()) ? null : a.getName();
    }

    private static String text(Object v, int max) {
        if (v == null) return null;
        String s = String.valueOf(v).trim();
        if (s.isEmpty()) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }

    private static Integer integer(Object v) {
        if (v == null || String.valueOf(v).isBlank()) return null;
        try {
            return (int) Math.round(Double.parseDouble(String.valueOf(v).replace(',', '.')));
        } catch (NumberFormatException e) {
            throw bad("Nombre invalide : " + v);
        }
    }

    private static Double decimal(Object v) {
        if (v == null || String.valueOf(v).isBlank()) return null;
        try {
            return Double.parseDouble(String.valueOf(v).replace(',', '.'));
        } catch (NumberFormatException e) {
            throw bad("Montant invalide : " + v);
        }
    }

    private static double round(double v) {
        return Math.round(v * 1000.0) / 1000.0;
    }

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }

    private static ResponseStatusException notFound(String msg) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, msg);
    }
}
