package com.ezzitouna.backend.returns;

import com.ezzitouna.backend.contact.MailService;
import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.service.StockMovementService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Retours clients.
 *
 *  - Le client demande un retour depuis « Suivi de commande » (référence +
 *    téléphone), dans les N jours qui suivent la livraison.
 *  - L'équipe accepte ou refuse, puis réceptionne le colis : chaque produit
 *    revendable est remis en stock (mouvement « Retour client »).
 *  - Le dossier est clôturé par un remboursement, un échange ou un avoir.
 *  - Le client reçoit un email à chaque étape (si son email est connu).
 */
@Service
public class ReturnService {

    public static final Map<String, String> REASONS = new LinkedHashMap<>();
    public static final Map<String, String> RESOLUTIONS = new LinkedHashMap<>();
    static {
        REASONS.put("DEFECTUEUX", "Produit défectueux");
        REASONS.put("ABIME", "Produit abîmé à la livraison");
        REASONS.put("ERREUR", "Erreur de produit");
        REASONS.put("NE_CONVIENT_PAS", "Ne convient pas");
        REASONS.put("AUTRE", "Autre raison");
        RESOLUTIONS.put("REMBOURSEMENT", "Remboursement");
        RESOLUTIONS.put("ECHANGE", "Échange");
        RESOLUTIONS.put("AVOIR", "Avoir");
    }

    private static final Map<String, String> STATUS_LABELS = Map.of(
            "DEMANDE", "reçue, en cours d'examen",
            "ACCEPTE", "acceptée",
            "REFUSE", "refusée",
            "RECU", "colis reçu, en cours de traitement",
            "CLOTURE", "traitée");

    private final ReturnRequestRepository repository;
    private final OrderRepository orderRepository;
    private final StockMovementService stockMovementService;
    private final NotificationService notificationService;
    private final MailService mailService;

    @Value("${app.returns.window-days:14}")
    private int windowDays;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public ReturnService(ReturnRequestRepository repository, OrderRepository orderRepository,
                         StockMovementService stockMovementService, NotificationService notificationService,
                         MailService mailService) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.stockMovementService = stockMovementService;
        this.notificationService = notificationService;
        this.mailService = mailService;
    }


    // =====================================================
    // CÔTÉ CLIENT
    // =====================================================

    /** Ce que le client peut retourner + ses demandes déjà faites. */
    @Transactional(readOnly = true)
    public Map<String, Object> forCustomer(String reference, String telephone) {

        Order order = findForCustomer(reference, telephone);
        List<ReturnRequest> existing = repository.findByOrderIdWithLines(order.getId());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("windowDays", windowDays);
        out.put("deadline", deadline(order) == null ? null : deadline(order).toString());
        out.put("eligible", eligibility(order) == null);
        out.put("reasonNotEligible", eligibility(order));
        out.put("reasons", REASONS);
        out.put("returnable", returnable(order, existing));
        out.put("returns", existing.stream().map(r -> view(r, false)).toList());
        return out;
    }

    @Transactional
    public Map<String, Object> requestByCustomer(Map<String, Object> body) {

        Order order = findForCustomer(str(body.get("reference")), str(body.get("telephone")));

        String why = eligibility(order);
        if (why != null) throw new ResponseStatusException(HttpStatus.CONFLICT, why);

        ReturnRequest r = build(order, body, "CLIENT");
        repository.save(r);

        notificationService.notify("RETURN_REQUESTED", "Demande de retour",
                order.getPrenom() + " " + order.getNom() + " demande un retour sur " + order.getReference()
                        + " (" + REASONS.get(r.getReason()) + ")",
                "/retours");

        mail(r, "Votre demande de retour " + r.getReference(),
                "Nous avons bien reçu votre demande de retour pour la commande " + order.getReference()
                        + ". Notre équipe vous répond sous 48 h.");

        return view(r, false);
    }


    // =====================================================
    // CÔTÉ ADMINISTRATION
    // =====================================================

    @Transactional(readOnly = true)
    public Map<String, Object> all() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("returns", repository.findAllWithLines().stream().map(r -> view(r, true)).toList());
        out.put("reasons", REASONS);
        out.put("resolutions", RESOLUTIONS);
        out.put("windowDays", windowDays);
        return out;
    }

    /** Retour saisi par l'équipe (client au téléphone…) : directement accepté, sans délai imposé. */
    @Transactional
    public Map<String, Object> createByAdmin(Map<String, Object> body) {
        String ref = str(body.get("orderReference"));
        if (ref == null) throw bad("Indiquez la référence de la commande.");
        Order order = orderRepository.findByReferenceIgnoreCase(ref.toUpperCase(Locale.ROOT))
                .orElseThrow(() -> notFound("Commande introuvable : " + ref));
        if (!"LIVREE".equals(order.getStatus())) throw bad("Seule une commande livrée peut faire l'objet d'un retour.");

        ReturnRequest r = build(order, body, "ADMIN");
        r.setStatus("ACCEPTE");
        r.setHandledBy(currentUser());
        r.setUpdatedAt(LocalDateTime.now());
        repository.save(r);
        return view(r, true);
    }

    @Transactional
    public Map<String, Object> accept(Long id, Map<String, Object> body) {
        ReturnRequest r = find(id);
        expect(r, "DEMANDE");
        r.setStatus("ACCEPTE");
        note(r, body);
        touch(r);
        mail(r, "Retour " + r.getReference() + " accepté",
                "Votre demande de retour est acceptée. Gardez le produit dans son emballage : "
                        + "nous vous appelons pour organiser la récupération du colis."
                        + (r.getAdminNote() == null ? "" : "\n\nMessage de l'équipe : " + r.getAdminNote()));
        return view(r, true);
    }

    @Transactional
    public Map<String, Object> refuse(Long id, Map<String, Object> body) {
        ReturnRequest r = find(id);
        expect(r, "DEMANDE", "ACCEPTE");
        if (str(body == null ? null : body.get("note")) == null) {
            throw bad("Expliquez au client pourquoi le retour est refusé.");
        }
        r.setStatus("REFUSE");
        note(r, body);
        r.setClosedAt(LocalDateTime.now());
        touch(r);
        mail(r, "Retour " + r.getReference() + " refusé",
                "Nous ne pouvons pas accepter votre demande de retour.\n\nMotif : " + r.getAdminNote());
        return view(r, true);
    }

    /** Colis reçu : body = { lines: [ { id, restock } ] } ; restock absent = remis en stock. */
    @Transactional
    public Map<String, Object> receive(Long id, Map<String, Object> body) {

        ReturnRequest r = find(id);
        expect(r, "DEMANDE", "ACCEPTE");

        Map<Long, Boolean> restock = new HashMap<>();
        if (body != null && body.get("lines") instanceof List<?> list) {
            for (Object o : list) {
                if (o instanceof Map<?, ?> m && m.get("id") != null) {
                    restock.put(Long.valueOf(String.valueOf(m.get("id"))), !Boolean.FALSE.equals(m.get("restock")));
                }
            }
        }

        String reason = "Retour client " + r.getReference() + " (commande " + r.getOrder().getReference() + ")";
        for (ReturnLine l : r.getLines()) {
            boolean back = restock.getOrDefault(l.getId(), true) && l.getProduct() != null;
            l.setRestocked(back);
            if (back) {
                stockMovementService.addMovement(l.getProduct().getId(), "RETURNED", l.getQuantity(), reason);
            }
        }

        r.setStatus("RECU");
        r.setReceivedAt(LocalDateTime.now());
        note(r, body);
        touch(r);
        return view(r, true);
    }

    /** Clôture : body = { resolution, refundAmount, note }. */
    @Transactional
    public Map<String, Object> close(Long id, Map<String, Object> body) {

        ReturnRequest r = find(id);
        expect(r, "RECU", "ACCEPTE");

        String resolution = str(body == null ? null : body.get("resolution"));
        if (resolution == null || !RESOLUTIONS.containsKey(resolution)) throw bad("Choisissez remboursement, échange ou avoir.");

        Double amount = null;
        if (!"ECHANGE".equals(resolution)) {
            Object raw = body.get("refundAmount");
            try {
                amount = raw == null || String.valueOf(raw).isBlank() ? value(r) : Double.parseDouble(String.valueOf(raw).replace(',', '.'));
            } catch (NumberFormatException e) {
                throw bad("Montant invalide.");
            }
            double max = Math.round(value(r) * 1000.0) / 1000.0 + nz(r.getOrder().getShippingFee());
            if (amount < 0 || amount > max + 0.0005) {
                throw bad("Le montant ne peut pas dépasser " + String.format(Locale.FRANCE, "%.3f", max) + " DT.");
            }
        }

        r.setResolution(resolution);
        r.setRefundAmount(amount == null ? null : Math.round(amount * 1000.0) / 1000.0);
        r.setStatus("CLOTURE");
        r.setClosedAt(LocalDateTime.now());
        note(r, body);
        touch(r);

        String what = switch (resolution) {
            case "REMBOURSEMENT" -> "Vous serez remboursé(e) de " + String.format(Locale.FRANCE, "%.3f", r.getRefundAmount()) + " DT.";
            case "AVOIR" -> "Un avoir de " + String.format(Locale.FRANCE, "%.3f", r.getRefundAmount()) + " DT est à votre disposition pour votre prochaine commande.";
            default -> "Le produit de remplacement vous sera livré prochainement.";
        };
        mail(r, "Retour " + r.getReference() + " traité", "Votre retour est traité. " + what);
        return view(r, true);
    }


    // =====================================================
    // OUTILS
    // =====================================================

    private ReturnRequest build(Order order, Map<String, Object> body, String source) {

        String reason = str(body.get("reason"));
        if (reason == null || !REASONS.containsKey(reason)) throw bad("Choisissez la raison du retour.");

        String comment = str(body.get("comment"));
        if (comment != null && comment.length() > 1000) comment = comment.substring(0, 1000);
        if ("AUTRE".equals(reason) && comment == null) throw bad("Expliquez la raison du retour.");

        Map<Long, Integer> available = returnableQuantities(order, repository.findByOrderIdWithLines(order.getId()));

        ReturnRequest r = new ReturnRequest();
        r.setReference(nextReference());
        r.setOrder(order);
        r.setReason(reason);
        r.setCustomerComment(comment);
        r.setSource(source);

        if (!(body.get("lines") instanceof List<?> raw) || raw.isEmpty()) throw bad("Choisissez au moins un produit à retourner.");

        Map<Long, Integer> wanted = new LinkedHashMap<>();
        for (Object o : raw) {
            if (!(o instanceof Map<?, ?> m)) continue;
            try {
                Long pid = Long.valueOf(String.valueOf(m.get("productId")));
                int q = (int) Math.round(Double.parseDouble(String.valueOf(m.get("quantity"))));
                if (q > 0) wanted.merge(pid, q, Integer::sum);
            } catch (NumberFormatException e) {
                throw bad("Ligne de retour invalide.");
            }
        }
        if (wanted.isEmpty()) throw bad("Choisissez au moins un produit à retourner.");

        for (Map.Entry<Long, Integer> e : wanted.entrySet()) {
            OrderItem item = order.getItems().stream()
                    .filter(i -> i.getProduct() != null && i.getProduct().getId().equals(e.getKey()))
                    .findFirst()
                    .orElseThrow(() -> bad("Ce produit ne fait pas partie de la commande."));
            int max = available.getOrDefault(e.getKey(), 0);
            if (e.getValue() > max) {
                throw bad("Vous pouvez retourner au plus " + max + " × « " + name(item) + " ».");
            }
            ReturnLine l = new ReturnLine();
            l.setReturnRequest(r);
            l.setProduct(item.getProduct());
            l.setProductName(name(item));
            l.setQuantity(e.getValue());
            l.setUnitPrice(unitPrice(item));
            r.getLines().add(l);
        }
        return r;
    }

    /** null = retour possible ; sinon la raison lisible. */
    private String eligibility(Order order) {
        if (!"LIVREE".equals(order.getStatus())) return "Un retour est possible une fois la commande livrée.";
        LocalDate end = deadline(order);
        if (end != null && LocalDate.now().isAfter(end)) {
            return "Le délai de retour de " + windowDays + " jours après la livraison est dépassé.";
        }
        return null;
    }

    private LocalDate deadline(Order order) {
        LocalDateTime delivered = order.getCompletedDate() != null ? order.getCompletedDate() : order.getUpdatedAt();
        return delivered == null ? null : delivered.toLocalDate().plusDays(windowDays);
    }

    /** Quantité encore retournable par produit (commandée − déjà demandée hors refus). */
    private static Map<Long, Integer> returnableQuantities(Order order, List<ReturnRequest> existing) {
        Map<Long, Integer> q = new LinkedHashMap<>();
        for (OrderItem i : order.getItems()) {
            if (i.getProduct() != null) q.merge(i.getProduct().getId(), i.getQuantity() == null ? 0 : i.getQuantity(), Integer::sum);
        }
        for (ReturnRequest r : existing) {
            if ("REFUSE".equals(r.getStatus())) continue;
            for (ReturnLine l : r.getLines()) {
                if (l.getProduct() != null) q.computeIfPresent(l.getProduct().getId(), (k, v) -> Math.max(0, v - l.getQuantity()));
            }
        }
        return q;
    }

    private static List<Map<String, Object>> returnable(Order order, List<ReturnRequest> existing) {
        Map<Long, Integer> q = returnableQuantities(order, existing);
        List<Map<String, Object>> out = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        for (OrderItem i : order.getItems()) {
            if (i.getProduct() == null || !seen.add(i.getProduct().getId())) continue;
            Map<String, Object> v = new LinkedHashMap<>();
            v.put("productId", i.getProduct().getId());
            v.put("productName", name(i));
            v.put("image", i.getProduct().getImage());
            v.put("unitPrice", unitPrice(i));
            v.put("maxQuantity", q.getOrDefault(i.getProduct().getId(), 0));
            out.add(v);
        }
        return out;
    }

    private Map<String, Object> view(ReturnRequest r, boolean admin) {
        Map<String, Object> v = new LinkedHashMap<>();
        v.put("id", r.getId());
        v.put("reference", r.getReference());
        v.put("status", r.getStatus());
        v.put("reason", r.getReason());
        v.put("reasonLabel", REASONS.get(r.getReason()));
        v.put("comment", r.getCustomerComment());
        v.put("adminNote", r.getAdminNote());
        v.put("resolution", r.getResolution());
        v.put("refundAmount", r.getRefundAmount());
        v.put("createdAt", r.getCreatedAt());
        v.put("receivedAt", r.getReceivedAt());
        v.put("closedAt", r.getClosedAt());
        v.put("value", Math.round(value(r) * 1000.0) / 1000.0);

        List<Map<String, Object>> lines = new ArrayList<>();
        for (ReturnLine l : r.getLines()) {
            Map<String, Object> lv = new LinkedHashMap<>();
            lv.put("id", l.getId());
            lv.put("productId", l.getProduct() == null ? null : l.getProduct().getId());
            lv.put("productName", l.getProductName());
            lv.put("quantity", l.getQuantity());
            lv.put("unitPrice", l.getUnitPrice());
            lv.put("restocked", l.getRestocked());
            lines.add(lv);
        }
        v.put("lines", lines);

        if (admin) {
            Order o = r.getOrder();
            v.put("source", r.getSource());
            v.put("handledBy", r.getHandledBy());
            v.put("updatedAt", r.getUpdatedAt());
            v.put("orderId", o.getId());
            v.put("orderReference", o.getReference());
            v.put("orderTotal", o.getTotal());
            v.put("orderShippingFee", o.getShippingFee());
            v.put("deliveredAt", o.getCompletedDate());
            v.put("customerName", (nz(o.getPrenom()) + " " + nz(o.getNom())).trim());
            v.put("customerPhone", o.getTelephone());
            v.put("customerEmail", o.getEmail());
            v.put("city", o.getVille());
        }
        return v;
    }

    private void mail(ReturnRequest r, String subject, String message) {
        Order o = r.getOrder();
        if (o.getEmail() == null || o.getEmail().isBlank() || !mailService.isConfigured()) return;
        String link = frontendUrl + "/suivi-commande?ref=" + o.getReference();
        String plain = "Bonjour " + nz(o.getPrenom()) + ",\n\n" + message + "\n\nSuivre votre retour : " + link
                + "\n\nL'équipe Ezzitouna";
        String html = MailService.layout(
                "<p>Bonjour " + MailService.esc(nz(o.getPrenom())) + ",</p>"
                        + "<p>" + MailService.esc(message).replace("\n", "<br>") + "</p>"
                        + "<p>Statut de votre retour <strong>" + MailService.esc(r.getReference()) + "</strong> : "
                        + MailService.esc(STATUS_LABELS.getOrDefault(r.getStatus(), r.getStatus())) + ".</p>"
                        + "<p><a href=\"" + MailService.esc(link) + "\">Suivre ma commande et mon retour</a></p>");
        mailService.sendAsync(o.getEmail(), subject, plain, html, null);
    }

    private Order findForCustomer(String reference, String telephone) {
        if (reference == null || telephone == null) throw bad("Référence et téléphone obligatoires.");
        return orderRepository.findByReferenceIgnoreCase(reference.trim().toUpperCase(Locale.ROOT))
                .filter(o -> phoneMatches(o.getTelephone(), telephone))
                .orElseThrow(() -> notFound("Aucune commande trouvée avec cette référence et ce numéro de téléphone."));
    }

    private static boolean phoneMatches(String stored, String given) {
        String a = stored == null ? "" : stored.replaceAll("\\D", "");
        String b = given == null ? "" : given.replaceAll("\\D", "");
        return a.length() >= 8 && b.length() >= 8 && a.substring(a.length() - 8).equals(b.substring(b.length() - 8));
    }

    private static double value(ReturnRequest r) {
        return r.getLines().stream().mapToDouble(l -> nz(l.getUnitPrice()) * l.getQuantity()).sum();
    }

    private static Double unitPrice(OrderItem i) {
        if (i.getUnitPrice() != null) return i.getUnitPrice();
        Product p = i.getProduct();
        return p == null ? null : p.getPrice();
    }

    private static String name(OrderItem i) {
        if (i.getProductName() != null) return i.getProductName();
        return i.getProduct() == null ? "Produit" : i.getProduct().getName();
    }

    private void note(ReturnRequest r, Map<String, Object> body) {
        String n = str(body == null ? null : body.get("note"));
        if (n != null) r.setAdminNote(n.length() > 1000 ? n.substring(0, 1000) : n);
    }

    private void touch(ReturnRequest r) {
        r.setUpdatedAt(LocalDateTime.now());
        r.setHandledBy(currentUser());
    }

    private static void expect(ReturnRequest r, String... allowed) {
        if (!Arrays.asList(allowed).contains(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Action impossible : ce retour est déjà « " + r.getStatus().toLowerCase(Locale.ROOT) + " ».");
        }
    }

    private String nextReference() {
        String prefix = "RT-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "-";
        long n = repository.countByReferenceStartingWith(prefix) + 1;
        String ref = prefix + String.format("%03d", n);
        while (repository.countByReferenceStartingWith(ref) > 0) ref = prefix + String.format("%03d", ++n);
        return ref;
    }

    private ReturnRequest find(Long id) {
        return repository.findById(id).orElseThrow(() -> notFound("Retour introuvable."));
    }

    private static String currentUser() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        return a == null || "anonymousUser".equals(a.getPrincipal()) ? null : a.getName();
    }

    private static String str(Object v) {
        if (v == null) return null;
        String s = String.valueOf(v).trim();
        return s.isEmpty() ? null : s;
    }

    private static double nz(Double v) {
        return v == null ? 0 : v;
    }

    private static String nz(String v) {
        return v == null ? "" : v;
    }

    private static ResponseStatusException bad(String m) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, m);
    }

    private static ResponseStatusException notFound(String m) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, m);
    }
}
