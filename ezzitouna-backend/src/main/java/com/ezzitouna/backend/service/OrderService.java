package com.ezzitouna.backend.service;

import com.ezzitouna.backend.dto.OrderQuoteResponse;
import com.ezzitouna.backend.dto.OrderRequest;
import com.ezzitouna.backend.dto.OrderTrackingResponse;
import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.contact.MailService;
import com.ezzitouna.backend.coupon.CouponService;
import com.ezzitouna.backend.courier.Courier;
import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.UserRepository;
import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class OrderService {

    // =========================================================
    // STATUTS
    // =========================================================

    public static final String EN_ATTENTE = "EN_ATTENTE";
    public static final String EN_PREPARATION = "EN_PREPARATION";
    public static final String EXPEDIEE = "EXPEDIEE";
    public static final String LIVREE = "LIVREE";
    public static final String ANNULEE = "ANNULEE";

    /**
     * Transitions autorisées.
     * Une commande avance étape par étape, et peut être
     * annulée tant qu'elle n'est pas livrée.
     */
    private static final Map<String, Set<String>> TRANSITIONS = Map.of(
            EN_ATTENTE, Set.of(EN_PREPARATION, ANNULEE),
            EN_PREPARATION, Set.of(EXPEDIEE, ANNULEE),
            EXPEDIEE, Set.of(LIVREE, ANNULEE),
            LIVREE, Set.of(),
            ANNULEE, Set.of()
    );

    private static final Pattern PHONE_TN =
            Pattern.compile("^(\\+216|00216)?[2-9]\\d{7}$");

    private static final Pattern EMAIL =
            Pattern.compile("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$");

    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private static final SecureRandom RANDOM = new SecureRandom();

    private static final int MAX_QUANTITY_PER_LINE = 100;


    private final OrderRepository repository;
    private final ProductRepository productRepository;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;
    private final StockMovementService stockMovementService;
    private final NotificationService notifications;
    private final CouponService couponService;
    private final MailService mailService;
    private final com.ezzitouna.backend.service.CustomizationService customizationService;

    /** Adresse du site (liens dans les emails) */
    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    /**
     * Anti-spam : nombre max de commandes EN_ATTENTE
     * pour un même numéro de téléphone.
     */
    @Value("${app.order.max-pending-per-phone:3}")
    private int maxPendingPerPhone;


    public OrderService(
            OrderRepository repository,
            ProductRepository productRepository,
            AuditLogService auditLogService,
            UserRepository userRepository,
            StockMovementService stockMovementService,
            NotificationService notifications,
            CouponService couponService,
            MailService mailService,
            CustomizationService customizationService
    ) {
        this.repository = repository;
        this.productRepository = productRepository;
        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
        this.stockMovementService = stockMovementService;
        this.notifications = notifications;
        this.couponService = couponService;
        this.mailService = mailService;
        this.customizationService = customizationService;
    }


    // =========================================================
    // GET ACTIVE ORDERS
    // =========================================================

    public List<Order> getAllOrders() {

        return repository.findActiveOrders();

    }


    // =========================================================
    // GET ONE ORDER
    // =========================================================

    public Order getOrderById(Long id) {

        return findOrder(id);

    }


    // =========================================================
    // QUOTE (devis sans enregistrer)
    // =========================================================
    // Utilisé par le panier / checkout pour afficher les vrais
    // prix (promotions comprises) et vérifier le stock.
    // =========================================================

    @Transactional(readOnly = true)
    public OrderQuoteResponse quote(List<OrderRequest.Item> items) {
        return quote(items, null);
    }

    @Transactional(readOnly = true)
    public OrderQuoteResponse quote(List<OrderRequest.Item> items, String couponCode) {

        Map<Long, Integer> merged = mergeItems(items);

        LocalDateTime now = LocalDateTime.now();

        OrderQuoteResponse quote = new OrderQuoteResponse();

        double subtotal = 0.0;

        for (Map.Entry<Long, Integer> entry : merged.entrySet()) {

            Product product = productRepository.findById(entry.getKey())
                    .orElseThrow(() -> new RuntimeException(
                            "Produit introuvable : " + entry.getKey()
                    ));

            int quantity = entry.getValue();

            double unitPrice = PriceUtils.effectivePrice(product, now);

            double lineTotal = PriceUtils.round(unitPrice * quantity);

            subtotal += lineTotal;

            quote.getLines().add(new OrderQuoteResponse.Line(
                    product.getId(),
                    product.getName(),
                    product.getImage(),
                    quantity,
                    unitPrice,
                    product.getPrice() == null ? 0.0 : PriceUtils.round(product.getPrice()),
                    PriceUtils.isPromotionActive(product, now),
                    lineTotal,
                    product.getQuantity() == null ? 0 : product.getQuantity()
            ));
        }

        subtotal = PriceUtils.round(subtotal);

        double shipping = computeShipping(subtotal);

        CouponService.Applied applied = couponService.apply(couponCode, subtotal);

        quote.setSubtotal(subtotal);
        quote.setShippingFee(shipping);
        quote.setDiscount(applied.discount());
        quote.setCouponCode(applied.ok() ? applied.coupon().getCode() : null);
        quote.setCouponValid(applied.ok());
        quote.setCouponMessage(applied.message());
        quote.setTotal(PriceUtils.round(subtotal - applied.discount() + shipping));

        return quote;

    }


    // =========================================================
    // CREATE ORDER (public - client)
    // =========================================================

    @Transactional
    public Order create(OrderRequest request) {
        return create(request, null);
    }

    @Transactional
    public Order create(OrderRequest request, com.ezzitouna.backend.customer.Customer customer) {

        if (request == null) {
            throw new RuntimeException("Requête de commande vide.");
        }

        // ---------------- client ----------------

        String nom = required(request.getNom(), "Le nom est obligatoire.");
        String prenom = required(request.getPrenom(), "Le prénom est obligatoire.");
        String adresse = required(request.getAdresseLivraison(), "L'adresse de livraison est obligatoire.");

        if (adresse.length() < 5) {
            throw new RuntimeException("L'adresse de livraison est trop courte.");
        }

        String telephone = normalizePhone(request.getTelephone());

        if (!PHONE_TN.matcher(telephone).matches()) {
            throw new RuntimeException(
                    "Numéro de téléphone invalide (8 chiffres, ex : 22 123 456)."
            );
        }

        String email = trimToNull(request.getEmail());

        if (email != null && !EMAIL.matcher(email).matches()) {
            throw new RuntimeException("Adresse email invalide.");
        }

        // ---------------- anti-spam ----------------

        if (maxPendingPerPhone > 0
                && repository.countByTelephoneAndStatus(telephone, EN_ATTENTE) >= maxPendingPerPhone) {

            throw new RuntimeException(
                    "Vous avez déjà " + maxPendingPerPhone
                            + " commandes en attente. Nous vous contacterons très bientôt."
            );
        }

        // ---------------- lignes ----------------

        Map<Long, Integer> merged = mergeItems(request.getItems());

        LocalDateTime now = LocalDateTime.now();

        Order order = new Order();
        order.setNom(nom);
        order.setPrenom(prenom);
        order.setTelephone(telephone);
        order.setEmail(email);
        order.setAdresseLivraison(adresse);
        order.setVille(trimToNull(request.getVille()));
        order.setNotes(trimToNull(request.getNotes()));
        order.setStatus(EN_ATTENTE);
        order.setPaymentMethod("PAIEMENT_A_LA_LIVRAISON");
        order.setStockDeducted(false);
        order.setReference(generateReference());

        double subtotal = 0.0;

        for (Map.Entry<Long, Integer> entry : merged.entrySet()) {

            Product product = productRepository.findById(entry.getKey())
                    .orElseThrow(() -> new RuntimeException(
                            "Produit introuvable : " + entry.getKey()
                    ));

            int quantity = entry.getValue();

            if (Boolean.FALSE.equals(product.getAvailable())) {
                throw new RuntimeException(
                        "Le produit \"" + product.getName() + "\" n'est plus disponible."
                );
            }

            int stock = product.getQuantity() == null ? 0 : product.getQuantity();

            if (quantity > stock) {
                throw new RuntimeException(
                        stock <= 0
                                ? "Le produit \"" + product.getName() + "\" est en rupture de stock."
                                : "Stock insuffisant pour \"" + product.getName()
                                + "\" (disponible : " + stock + ")."
                );
            }

            if (product.getPrice() == null) {
                throw new RuntimeException(
                        "Le prix du produit est manquant : " + product.getName()
                );
            }

            double unitPrice = PriceUtils.effectivePrice(product, now);

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setQuantity(quantity);
            item.setUnitPrice(unitPrice);

            order.getItems().add(item);

            subtotal += unitPrice * quantity;
        }

        subtotal = PriceUtils.round(subtotal);

        double shipping = computeShipping(subtotal);

        // Code promo : refusé = erreur claire (le client l'a vu dans le devis)
        CouponService.Applied applied = couponService.apply(request.getCouponCode(), subtotal);
        if (request.getCouponCode() != null && !request.getCouponCode().isBlank() && !applied.ok()) {
            throw new RuntimeException(applied.message() != null ? applied.message() : "Code promo invalide.");
        }

        order.setSubtotal(subtotal);
        order.setShippingFee(shipping);
        order.setDiscount(applied.discount());
        order.setCouponCode(applied.ok() ? applied.coupon().getCode() : null);
        order.setTotal(PriceUtils.round(subtotal - applied.discount() + shipping));
        order.setCustomer(customer);

        Order saved = repository.save(order);

        if (applied.ok()) {
            couponService.markUsed(applied.coupon());
        }

        sendStatusEmail(saved);

        notifications.notify(
                "NEW_ORDER",
                "Nouvelle commande " + saved.getReference(),
                saved.getPrenom() + " " + saved.getNom()
                        + (saved.getVille() != null ? " (" + saved.getVille() + ")" : "")
                        + " · " + String.format(java.util.Locale.FRANCE, "%.3f DT", saved.getTotal()),
                "/orders"
        );

        return saved;

    }


    // =========================================================
    // PUBLIC TRACKING
    // =========================================================
    // Le client doit fournir la référence ET le téléphone
    // utilisé lors de la commande.
    // =========================================================

    @Transactional(readOnly = true)
    public OrderTrackingResponse track(String reference, String telephone) {

        String ref = required(reference, "La référence est obligatoire.").toUpperCase();
        String phone = normalizePhone(required(telephone, "Le téléphone est obligatoire."));

        Order order = repository.findByReferenceIgnoreCase(ref)
                .filter(o -> phoneMatches(o.getTelephone(), phone))
                .orElseThrow(() -> new RuntimeException(
                        "Aucune commande trouvée avec cette référence et ce numéro de téléphone."
                ));

        OrderTrackingResponse response = new OrderTrackingResponse();
        response.setReference(order.getReference());
        response.setStatus(order.getStatus());
        response.setPrenom(order.getPrenom());
        response.setAdresseLivraison(order.getAdresseLivraison());
        response.setVille(order.getVille());
        response.setDateCommande(order.getDateCommande());
        response.setUpdatedAt(order.getUpdatedAt());
        response.setCompletedDate(order.getCompletedDate());
        response.setCancellationReason(order.getCancellationReason());
        response.setSubtotal(nz(order.getSubtotal()));
        response.setShippingFee(nz(order.getShippingFee()));
        response.setDiscount(nz(order.getDiscount()));
        response.setTotal(nz(order.getTotal()));

        for (OrderItem item : order.getItems()) {

            Product p = item.getProduct();

            double unit = item.getUnitPrice() != null
                    ? item.getUnitPrice()
                    : (p != null && p.getPrice() != null ? p.getPrice() : 0.0);

            response.getItems().add(new OrderQuoteResponse.Line(
                    p == null ? null : p.getId(),
                    item.getProductName() != null ? item.getProductName() : (p == null ? "" : p.getName()),
                    p == null ? null : p.getImage(),
                    item.getQuantity() == null ? 0 : item.getQuantity(),
                    unit,
                    p == null || p.getPrice() == null ? unit : p.getPrice(),
                    false,
                    item.getLineTotal(),
                    0
            ));
        }

        return response;

    }


    // =========================================================
    // ADMIN TAKE ORDER
    // =========================================================

    @Transactional
    public Order takeOrder(Long id) {

        Order order = findOrder(id);

        User admin = currentUser();

        if (!"ADMIN".equals(admin.getRole())) {
            throw new RuntimeException("Seuls les ADMIN peuvent prendre une commande.");
        }

        if (!Boolean.TRUE.equals(admin.getActive())) {
            throw new RuntimeException("Votre compte ADMIN est désactivé.");
        }

        if (order.getAdmin() != null) {
            throw new RuntimeException(
                    "Cette commande est déjà prise par " + order.getAdmin().getUsername() + "."
            );
        }

        if (isFinal(order.getStatus())) {
            throw new RuntimeException("Cette commande est déjà terminée.");
        }

        order.setAdmin(admin);
        order.setTakenAt(LocalDateTime.now());

        Order saved = repository.save(order);

        audit(admin, "TAKE_ORDER " + label(order));

        return saved;

    }


    // =========================================================
    // ADMIN RELEASE ORDER (rendre la commande)
    // =========================================================
    // Possible uniquement tant qu'elle est EN_ATTENTE.
    // =========================================================

    @Transactional
    public Order releaseOrder(Long id) {

        Order order = findOrder(id);

        User user = currentUser();

        if (order.getAdmin() == null) {
            throw new RuntimeException("Cette commande n'est prise par aucun admin.");
        }

        boolean isOwner = order.getAdmin().getId().equals(user.getId());

        if (!isOwner && !"SUPER_ADMIN".equals(user.getRole())) {
            throw new RuntimeException("Vous ne pouvez libérer que vos propres commandes.");
        }

        if (!EN_ATTENTE.equals(normalizeStatus(order.getStatus()))) {
            throw new RuntimeException(
                    "Seule une commande EN_ATTENTE peut être libérée."
            );
        }

        order.setAdmin(null);
        order.setTakenAt(null);

        Order saved = repository.save(order);

        audit(user, "RELEASE_ORDER " + label(order));

        return saved;

    }


    // =========================================================
    // GET ORDERS BY ADMIN
    // =========================================================

    public List<Order> getOrdersByAdmin(Long adminId) {

        return repository.findByAdminId(adminId);

    }


    // =========================================================
    // COUNT ORDERS BY ADMIN
    // =========================================================

    public long countOrdersByAdmin(Long adminId) {

        return repository.countByAdminId(adminId);

    }


    // =========================================================
    // COUNT DELIVERED ORDERS BY ADMIN
    // =========================================================

    public long countDeliveredOrdersByAdmin(Long adminId) {

        return repository.countByAdminIdAndStatus(adminId, LIVREE);

    }


    // =========================================================
    // REVENUE BY ADMIN
    // =========================================================

    public double calculateRevenueByAdmin(Long adminId) {

        Double revenue = repository.calculateRevenueByAdmin(adminId);

        return revenue == null ? 0.0 : revenue;

    }


    // =========================================================
    // UPDATE STATUS
    // =========================================================

    @Transactional
    public Order updateStatus(
            Long id,
            String status,
            String cancellationReason
    ) {

        Order order = findOrder(id);

        User user = currentUser();

        if (status == null || status.isBlank()) {
            throw new RuntimeException("Le statut est obligatoire.");
        }

        String current = normalizeStatus(order.getStatus());
        String next = normalizeStatus(status);

        if (!TRANSITIONS.containsKey(next)) {
            throw new RuntimeException("Statut invalide : " + next);
        }

        if (isFinal(current)) {
            throw new RuntimeException("Cette commande est déjà terminée.");
        }

        if (current.equals(next)) {
            return order;
        }

        // ---------------- droits ----------------
        // ADMIN : uniquement sur les commandes qu'il a prises.
        // SUPER_ADMIN : sur toutes les commandes.

        boolean superAdmin = "SUPER_ADMIN".equals(user.getRole());

        if (!superAdmin) {

            if (order.getAdmin() == null) {
                throw new RuntimeException(
                        "Prenez d'abord la commande avant de changer son statut."
                );
            }

            if (!order.getAdmin().getId().equals(user.getId())) {
                throw new RuntimeException(
                        "Cette commande est gérée par " + order.getAdmin().getUsername() + "."
                );
            }
        }

        // ---------------- transition ----------------

        if (!TRANSITIONS.get(current).contains(next)) {
            throw new RuntimeException(
                    "Transition impossible : " + current + " → " + next
                            + ". Étapes suivantes possibles : " + TRANSITIONS.get(current)
            );
        }

        // ---------------- stock ----------------

        if (ANNULEE.equals(next)) {

            String reason = trimToNull(cancellationReason);

            if (reason == null) {
                throw new RuntimeException("La raison de l'annulation est obligatoire.");
            }

            if (Boolean.TRUE.equals(order.getStockDeducted())) {
                restoreStock(order, "Annulation commande " + label(order));
            }

            order.setCancellationReason(reason);
            order.setCancelledBy(user.getUsername());
            order.setCompletedDate(LocalDateTime.now());

        } else {

            // Le stock est déduit dès que la commande est confirmée
            // (passage en préparation ou au-delà).
            if (!Boolean.TRUE.equals(order.getStockDeducted())) {
                deductStock(order);
            }

            order.setCancellationReason(null);

            order.setCompletedDate(LIVREE.equals(next) ? LocalDateTime.now() : null);
        }

        order.setStatus(next);

        Order saved = repository.save(order);

        audit(user, "UPDATE_ORDER_STATUS " + label(order) + " " + current + " -> " + next);

        sendStatusEmail(saved);

        return saved;

    }


    // =========================================================
    // CLIENT : ANNULER SA COMMANDE (public)
    // =========================================================
    // Possible uniquement tant que la commande est EN_ATTENTE.
    // =========================================================

    @Transactional
    public OrderTrackingResponse cancelByClient(
            String reference,
            String telephone,
            String reason
    ) {

        String ref = required(reference, "La référence est obligatoire.").toUpperCase();
        String phone = normalizePhone(required(telephone, "Le téléphone est obligatoire."));

        Order order = repository.findByReferenceIgnoreCase(ref)
                .filter(o -> phoneMatches(o.getTelephone(), phone))
                .orElseThrow(() -> new RuntimeException(
                        "Aucune commande trouvée avec cette référence et ce numéro de téléphone."
                ));

        if (!EN_ATTENTE.equals(normalizeStatus(order.getStatus()))) {
            throw new RuntimeException(
                    "Cette commande est déjà en cours de traitement et ne peut plus être annulée en ligne. "
                            + "Contactez-nous par téléphone."
            );
        }

        if (Boolean.TRUE.equals(order.getStockDeducted())) {
            restoreStock(order, "Annulation client " + label(order));
        }

        String r = trimToNull(reason);

        order.setStatus(ANNULEE);
        order.setCancelledBy("CLIENT");
        order.setCancellationReason(
                "Annulée par le client" + (r == null ? "" : " : " + r)
        );
        order.setCompletedDate(LocalDateTime.now());

        repository.save(order);

        auditLogService.save("CLIENT_CANCEL_ORDER " + label(order), "client", order.getEmail());

        notifications.notify(
                "CLIENT_CANCEL",
                "Commande " + label(order) + " annulée par le client",
                r == null ? "Aucune raison donnée." : r,
                "/orders/history"
        );

        return track(order.getReference(), order.getTelephone());

    }


    // =========================================================
    // ADMIN : NOTE INTERNE
    // =========================================================

    @Transactional
    public Order updateAdminNote(Long id, String note) {

        Order order = findOrder(id);

        User user = currentUser();

        String n = trimToNull(note);

        if (n != null && n.length() > 2000) {
            throw new RuntimeException("La note ne doit pas dépasser 2000 caractères.");
        }

        order.setAdminNote(n);

        Order saved = repository.save(order);

        audit(user, "UPDATE_ORDER_NOTE " + label(order));

        return saved;

    }


    // =========================================================
    // ADMIN : RESUME (badge sidebar + notification)
    // =========================================================

    public Map<String, Object> summary() {

        Map<String, Object> result = new HashMap<>();

        result.put("pending", repository.countByStatus(EN_ATTENTE));
        result.put("unassigned", repository.countByAdminIsNullAndStatusIn(
                List.of(EN_ATTENTE, EN_PREPARATION, EXPEDIEE)
        ));
        result.put("latestOrderId", repository.findMaxId());

        return result;

    }


    // =========================================================
    // HISTORY
    // =========================================================

    public List<Order> getHistory() {

        return repository.findHistory();

    }


    // =========================================================
    // SEARCH HISTORY
    // =========================================================

    public List<Order> searchHistory(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return repository.findHistory();
        }

        return repository.searchHistory(keyword.trim());

    }


    // =========================================================
    // GLOBAL REVENUE
    // =========================================================

    public double calculateGlobalRevenue() {

        Double revenue = repository.calculateGlobalRevenue();

        return revenue == null ? 0.0 : revenue;

    }


    // =========================================================
    // DELETE ORDER (SUPER_ADMIN)
    // =========================================================

    @Transactional
    public void deleteOrder(Long id) {

        Order order = findOrder(id);

        User user = currentUser();

        // Rendre le stock si la commande n'a pas été livrée
        if (Boolean.TRUE.equals(order.getStockDeducted())
                && !LIVREE.equals(normalizeStatus(order.getStatus()))) {

            restoreStock(order, "Suppression commande " + label(order));
        }

        repository.delete(order);

        audit(user, "DELETE_ORDER " + label(order));

    }


    // =========================================================
    // MIGRATION DES ANCIENNES COMMANDES
    // =========================================================
    // Au démarrage : donne une référence, un sous-total et un
    // prix unitaire aux commandes créées avant cette version.
    // =========================================================

    // Appelée au démarrage par config/DatabaseUpgrade
    @Transactional
    public void migrateLegacyOrders() {

        List<Order> legacy = repository.findByReferenceIsNull();

        for (Order order : legacy) {

            order.setReference(generateReference());

            double subtotal = 0.0;

            if (order.getItems() != null) {

                for (OrderItem item : order.getItems()) {

                    if (item.getUnitPrice() == null && item.getProduct() != null) {
                        item.setUnitPrice(nz(item.getProduct().getPrice()));
                    }

                    if (item.getProductName() == null && item.getProduct() != null) {
                        item.setProductName(item.getProduct().getName());
                    }

                    subtotal += item.getLineTotal();
                }
            }

            // Les anciennes commandes n'avaient pas de frais de livraison
            // enregistrés : on garde le total existant.
            order.setSubtotal(PriceUtils.round(subtotal));

            if (order.getShippingFee() == null) {
                order.setShippingFee(0.0);
            }

            if (order.getTotal() == null || order.getTotal() <= 0) {
                order.setTotal(PriceUtils.round(subtotal + order.getShippingFee()));
            }

            if (order.getStockDeducted() == null) {
                order.setStockDeducted(false);
            }

            if (order.getPaymentMethod() == null) {
                order.setPaymentMethod("PAIEMENT_A_LA_LIVRAISON");
            }
        }

        if (!legacy.isEmpty()) {
            repository.saveAll(legacy);
        }

    }


    // =========================================================
    // HELPERS - STOCK
    // =========================================================

    // =========================================================
    // LIVREURS
    // =========================================================

    @Transactional
    public Order assignCourier(Long orderId, Courier courier) {

        Order order = findOrder(orderId);

        if (isFinal(normalizeStatus(order.getStatus()))) {
            throw new RuntimeException("Cette commande est déjà terminée.");
        }

        order.setCourier(courier);
        Order saved = repository.save(order);

        audit(currentUser(), (courier == null ? "UNASSIGN_COURIER " : "ASSIGN_COURIER " + courier.getName() + " ")
                + label(order));

        return saved;
    }

    /** Le livreur confirme la livraison depuis son lien. */
    @Transactional
    public void markDeliveredByCourier(Order order, String courierName) {

        String current = normalizeStatus(order.getStatus());

        if (!EXPEDIEE.equals(current) && !EN_PREPARATION.equals(current)) {
            throw new RuntimeException("Cette commande ne peut pas être marquée livrée (statut : " + current + ").");
        }
        if (!Boolean.TRUE.equals(order.getStockDeducted())) {
            deductStock(order);
        }

        order.setStatus(LIVREE);
        order.setCompletedDate(LocalDateTime.now());
        repository.save(order);

        notifications.notify("DELIVERED", "Commande livrée " + label(order),
                "Confirmée par le livreur " + courierName, "/orders/history");

        sendStatusEmail(order);
    }

    /** Le livreur signale un problème (client absent, adresse introuvable…). */
    @Transactional
    public void courierProblem(Order order, String courierName, String problem) {

        String line = "[" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM HH:mm")) + "] Livreur "
                + courierName + " : " + problem;
        String note = order.getAdminNote() == null ? line : order.getAdminNote() + "\n" + line;
        order.setAdminNote(note.length() > 2000 ? note.substring(note.length() - 2000) : note);
        repository.save(order);

        notifications.notify("DELIVERY_PROBLEM", "Problème de livraison " + label(order), problem, "/orders");
    }


    // =========================================================
    // EMAIL AU CLIENT À CHAQUE ÉTAPE
    // =========================================================

    private void sendStatusEmail(Order order) {

        if (order.getEmail() == null || order.getEmail().isBlank() || !mailService.isConfigured()) {
            return;
        }

        String status = normalizeStatus(order.getStatus());
        String title;
        String text;

        switch (status) {
            case EN_ATTENTE -> {
                title = "Nous avons bien reçu votre commande";
                text = "Merci pour votre commande. Notre équipe va vous appeler pour la confirmer.";
            }
            case EN_PREPARATION -> {
                title = "Votre commande est confirmée";
                text = "Votre commande est confirmée et en cours de préparation.";
            }
            case EXPEDIEE -> {
                title = "Votre commande est en route";
                text = "Votre commande a été remise au livreur. Préparez le montant en espèces : "
                        + String.format(Locale.FRANCE, "%.3f DT", nz(order.getTotal())) + ".";
            }
            case LIVREE -> {
                title = "Votre commande est livrée";
                text = "Merci pour votre confiance ! Vous pouvez laisser un avis sur les produits depuis notre site.";
            }
            case ANNULEE -> {
                title = "Votre commande est annulée";
                text = "Votre commande a été annulée"
                        + (order.getCancellationReason() != null ? " : " + order.getCancellationReason() : ".");
            }
            default -> {
                return;
            }
        }

        String ref = order.getReference() != null ? order.getReference() : "#" + order.getId();
        String trackUrl = frontendUrl + "/suivi-commande?ref=" + ref;

        StringBuilder lines = new StringBuilder();
        for (OrderItem i : order.getItems()) {
            lines.append("<tr><td style=\"padding:4px 0\">").append(MailService.esc(i.getProductName()))
                    .append(" × ").append(i.getQuantity()).append("</td><td style=\"text-align:right\">")
                    .append(String.format(Locale.FRANCE, "%.3f DT", nz(i.getUnitPrice()) * nz(i.getQuantity() == null ? null : i.getQuantity().doubleValue())))
                    .append("</td></tr>");
        }

        String html = MailService.layout(
                "<p style=\"margin:0 0 6px;color:#6D7262\">Commande " + MailService.esc(ref) + "</p>"
                        + "<h2 style=\"margin:0 0 14px;font-family:Georgia,serif;font-weight:normal\">" + MailService.esc(title) + "</h2>"
                        + "<p>Bonjour " + MailService.esc(order.getPrenom()) + ",</p>"
                        + "<p>" + MailService.esc(text) + "</p>"
                        + "<table style=\"width:100%;font-size:14px;border-top:1px solid #DEDBCB;margin-top:12px;padding-top:8px\">" + lines
                        + "<tr><td style=\"padding-top:8px\"><strong>Total</strong></td><td style=\"text-align:right;padding-top:8px\"><strong>"
                        + String.format(Locale.FRANCE, "%.3f DT", nz(order.getTotal())) + "</strong></td></tr></table>"
                        + MailService.button(trackUrl, "Suivre ma commande"));

        String plain = "Bonjour " + order.getPrenom() + ",\n\n" + text + "\n\nCommande " + ref + " - Total "
                + String.format(Locale.FRANCE, "%.3f DT", nz(order.getTotal())) + "\nSuivre : " + trackUrl;

        String to = order.getEmail();
        String subject = title + " (" + ref + ")";

        // Envoi après l'enregistrement en base
        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            mailService.sendAsync(to, subject, plain, html, null);
                        }
                    });
        } else {
            mailService.sendAsync(to, subject, plain, html, null);
        }
    }


    private void deductStock(Order order) {

        // 1) Vérifier tout le stock avant de toucher à quoi que ce soit
        for (OrderItem item : order.getItems()) {

            Product product = item.getProduct();

            int stock = product.getQuantity() == null ? 0 : product.getQuantity();

            int qty = item.getQuantity() == null ? 0 : item.getQuantity();

            if (qty > stock) {
                throw new RuntimeException(
                        "Stock insuffisant pour \"" + product.getName()
                                + "\" : disponible " + stock
                                + ", demandé " + item.getQuantity() + "."
                );
            }
        }

        // 2) Déduire (historisé dans les mouvements de stock)
        for (OrderItem item : order.getItems()) {

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                continue;
            }

            stockMovementService.addMovement(
                    item.getProduct().getId(),
                    "SOLD",
                    item.getQuantity(),
                    "Commande " + label(order)
            );
        }

        order.setStockDeducted(true);

        // Alerte stock faible / rupture après la vente
        for (OrderItem item : order.getItems()) {

            Product p = item.getProduct();
            int left = p.getQuantity() == null ? 0 : p.getQuantity();

            if (left <= 0) {
                notifications.notify("OUT_OF_STOCK", "Rupture : " + p.getName(),
                        "Le stock est à 0 après la commande " + label(order) + ".", "/stock");
            } else if (left <= 5) {
                notifications.notify("LOW_STOCK", "Stock faible : " + p.getName(),
                        "Il reste " + left + " unité(s).", "/stock");
            }
        }

    }

    private void restoreStock(Order order, String reason) {

        for (OrderItem item : order.getItems()) {

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                continue;
            }

            stockMovementService.addMovement(
                    item.getProduct().getId(),
                    "RETURNED",
                    item.getQuantity(),
                    reason
            );
        }

        order.setStockDeducted(false);

    }


    // =========================================================
    // HELPERS - GENERAL
    // =========================================================

    private Order findOrder(Long id) {

        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Commande introuvable avec id : " + id
                ));

    }

    private Map<Long, Integer> mergeItems(List<OrderRequest.Item> items) {

        if (items == null || items.isEmpty()) {
            throw new RuntimeException("La commande ne contient aucun produit.");
        }

        Map<Long, Integer> merged = new LinkedHashMap<>();

        for (OrderRequest.Item item : items) {

            if (item == null || item.getProductId() == null) {
                throw new RuntimeException("Produit invalide dans la commande.");
            }

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new RuntimeException("La quantité doit être supérieure à 0.");
            }

            merged.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }

        for (Map.Entry<Long, Integer> e : merged.entrySet()) {
            if (e.getValue() > MAX_QUANTITY_PER_LINE) {
                throw new RuntimeException(
                        "Quantité maximale par produit : " + MAX_QUANTITY_PER_LINE + "."
                );
            }
        }

        return merged;

    }

    /** Frais de livraison : réglés par l'admin dans Personnalisation. */
    private double computeShipping(double subtotal) {
        return PriceUtils.round(customizationService.shippingFor(subtotal));
    }

    private String generateReference() {

        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd"));

        for (int attempt = 0; attempt < 20; attempt++) {

            StringBuilder sb = new StringBuilder("EZ-").append(date).append('-');

            for (int i = 0; i < 5; i++) {
                sb.append(REF_CHARS.charAt(RANDOM.nextInt(REF_CHARS.length())));
            }

            String ref = sb.toString();

            if (!repository.existsByReference(ref)) {
                return ref;
            }
        }

        throw new RuntimeException("Impossible de générer une référence de commande.");

    }

    private User currentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            throw new RuntimeException("Utilisateur non authentifié.");
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable."));

    }

    private void audit(User user, String action) {

        if (user != null) {
            auditLogService.save(action, user.getUsername(), user.getEmail());
        }

    }

    private static String label(Order order) {

        return order.getReference() != null
                ? order.getReference()
                : "#" + order.getId();

    }

    private static boolean isFinal(String status) {

        String s = normalizeStatus(status);

        return LIVREE.equals(s) || ANNULEE.equals(s);

    }

    private static String normalizeStatus(String status) {

        return status == null ? EN_ATTENTE : status.trim().toUpperCase();

    }

    private static String required(String value, String message) {

        String v = trimToNull(value);

        if (v == null) {
            throw new RuntimeException(message);
        }

        return v;

    }

    private static String trimToNull(String value) {

        if (value == null) {
            return null;
        }

        String v = value.trim();

        return v.isEmpty() ? null : v;

    }

    private static String normalizePhone(String phone) {

        return phone == null ? "" : phone.replaceAll("[\\s.\\-()]", "");

    }

    /** Compare les 8 derniers chiffres (ignore +216 / 00216). */
    private static boolean phoneMatches(String stored, String given) {

        String a = normalizePhone(stored).replaceAll("\\D", "");
        String b = normalizePhone(given).replaceAll("\\D", "");

        if (a.length() < 8 || b.length() < 8) {
            return false;
        }

        return a.substring(a.length() - 8).equals(b.substring(b.length() - 8));

    }

    private static double nz(Double value) {

        return value == null ? 0.0 : value;

    }

}
