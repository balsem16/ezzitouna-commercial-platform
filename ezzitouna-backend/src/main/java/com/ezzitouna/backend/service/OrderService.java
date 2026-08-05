package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository repository;
    private final ProductRepository productRepository;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;


    public OrderService(
            OrderRepository repository,
            ProductRepository productRepository,
            AuditLogService auditLogService,
            UserRepository userRepository
    ) {
        this.repository = repository;
        this.productRepository = productRepository;
        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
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

        return repository.findById(id)
                .orElse(null);

    }


    // =========================================================
    // CREATE ORDER
    // =========================================================

    public Order save(Order order) {

        if (order.getStatus() == null
                || order.getStatus().isBlank()) {

            order.setStatus("EN_ATTENTE");

        }

        order.setAdmin(null);

        order.setCompletedDate(null);

        order.setCancellationReason(null);

        if (order.getItems() == null
                || order.getItems().isEmpty()) {

            throw new RuntimeException(
                    "La commande ne contient aucun produit."
            );

        }

        double total =
                calculateOrderTotal(order);

        order.setTotal(total);

        return repository.save(order);

    }


    // =========================================================
    // CALCULATE ORDER TOTAL
    // =========================================================

    private double calculateOrderTotal(Order order) {

        double total = 0.0;

        if (order.getItems() == null
                || order.getItems().isEmpty()) {

            return total;

        }

        for (OrderItem item : order.getItems()) {

            if (item.getProduct() == null
                    || item.getProduct().getId() == null) {

                throw new RuntimeException(
                        "Produit invalide dans la commande."
                );

            }

            if (item.getQuantity() == null
                    || item.getQuantity() <= 0) {

                throw new RuntimeException(
                        "La quantité doit être supérieure à 0."
                );

            }

            Long productId =
                    item.getProduct().getId();

            Product product =
                    productRepository
                            .findById(productId)
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Produit introuvable : "
                                                    + productId
                                    )
                            );

            if (product.getPrice() == null) {

                throw new RuntimeException(
                        "Le prix du produit est null : "
                                + product.getName()
                );

            }

            item.setProduct(product);

            item.setOrder(order);

            double itemTotal =
                    product.getPrice()
                            * item.getQuantity();

            total += itemTotal;

        }

        return total;

    }


    // =========================================================
    // ADMIN TAKE ORDER
    // =========================================================

    public Order takeOrder(Long id) {

        Order order =
                repository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Commande introuvable avec id : "
                                                + id
                                )
                        );

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                authentication.getPrincipal()
        )) {

            throw new RuntimeException(
                    "Utilisateur non authentifié."
            );

        }

        String email =
                authentication.getName();

        User admin =
                userRepository
                        .findByEmail(email)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Admin introuvable."
                                )
                        );

        if (!"ADMIN".equals(admin.getRole())) {

            throw new RuntimeException(
                    "Seuls les ADMIN peuvent prendre une commande."
            );

        }

        if (admin.getActive() == null
                || !admin.getActive()) {

            throw new RuntimeException(
                    "Votre compte ADMIN est désactivé."
            );

        }

        if (order.getAdmin() != null) {

            throw new RuntimeException(
                    "Cette commande est déjà prise par un admin."
            );

        }

        if ("LIVREE".equalsIgnoreCase(order.getStatus())
                || "ANNULEE".equalsIgnoreCase(order.getStatus())) {

            throw new RuntimeException(
                    "Cette commande est déjà terminée."
            );

        }

        if (order.getTotal() == null
                || order.getTotal() <= 0) {

            double total =
                    calculateOrderTotal(order);

            order.setTotal(total);

        }

        order.setAdmin(admin);

        Order saved =
                repository.save(order);

        auditLogService.save(
                "TAKE_ORDER",
                admin.getUsername(),
                admin.getEmail()
        );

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

        return repository.countByAdminIdAndStatus(
                adminId,
                "LIVREE"
        );

    }


    // =========================================================
    // REVENUE BY ADMIN
    // =========================================================

    public double calculateRevenueByAdmin(Long adminId) {

        Double revenue =
                repository.calculateRevenueByAdmin(adminId);

        if (revenue == null) {

            return 0.0;

        }

        return revenue;

    }


    // =========================================================
    // UPDATE STATUS
    // =========================================================

    public Order updateStatus(
            Long id,
            String status,
            String cancellationReason
    ) {

        Order order =
                repository.findById(id)
                        .orElse(null);

        if (order == null) {

            return null;

        }

        if (status == null
                || status.isBlank()) {

            throw new RuntimeException(
                    "Le statut est obligatoire."
            );

        }

        String newStatus =
                status.trim().toUpperCase();


        // =====================================================
        // VALID STATUSES
        // =====================================================

        if (!newStatus.equals("EN_ATTENTE")
                && !newStatus.equals("EN_PREPARATION")
                && !newStatus.equals("EXPEDIEE")
                && !newStatus.equals("LIVREE")
                && !newStatus.equals("ANNULEE")) {

            throw new RuntimeException(
                    "Statut invalide : "
                            + newStatus
            );

        }


        // =====================================================
        // IF ALREADY COMPLETED
        // =====================================================

        if ("LIVREE".equalsIgnoreCase(order.getStatus())
                || "ANNULEE".equalsIgnoreCase(order.getStatus())) {

            throw new RuntimeException(
                    "Cette commande est déjà terminée."
            );

        }


        // =====================================================
        // CANCELLATION
        // =====================================================

        if ("ANNULEE".equals(newStatus)) {

            if (cancellationReason == null
                    || cancellationReason.isBlank()) {

                throw new RuntimeException(
                        "La raison de l'annulation est obligatoire."
                );

            }

            order.setCancellationReason(
                    cancellationReason.trim()
            );

            order.setCompletedDate(
                    LocalDateTime.now()
            );

        }


        // =====================================================
        // DELIVERED
        // =====================================================

        if ("LIVREE".equals(newStatus)) {

            order.setCompletedDate(
                    LocalDateTime.now()
            );

            order.setCancellationReason(null);

        }


        // =====================================================
        // OTHER STATUS
        // =====================================================

        if (!"LIVREE".equals(newStatus)
                && !"ANNULEE".equals(newStatus)) {

            order.setCompletedDate(null);

            order.setCancellationReason(null);

        }


        // =====================================================
        // SET STATUS
        // =====================================================

        order.setStatus(newStatus);


        // =====================================================
        // SAVE
        // =====================================================

        Order saved =
                repository.save(order);


        // =====================================================
        // AUDIT
        // =====================================================

        logAction(
                "UPDATE_ORDER_STATUS"
        );


        return saved;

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

    public List<Order> searchHistory(
            String keyword
    ) {

        if (keyword == null
                || keyword.isBlank()) {

            return repository.findHistory();

        }

        return repository.searchHistory(
                keyword.trim()
        );

    }


    // =========================================================
    // GLOBAL REVENUE
    // =========================================================

    public double calculateGlobalRevenue() {

        Double revenue =
                repository.calculateGlobalRevenue();

        if (revenue == null) {

            return 0.0;

        }

        return revenue;

    }


    // =========================================================
    // DELETE ORDER
    // =========================================================

    public void deleteOrder(Long id) {

        repository.deleteById(id);

        logAction(
                "DELETE_ORDER"
        );

    }


    // =========================================================
    // AUDIT LOG
    // =========================================================

    private void logAction(String action) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                authentication.getPrincipal()
        )) {

            return;

        }

        String email =
                authentication.getName();

        User user =
                userRepository
                        .findByEmail(email)
                        .orElse(null);

        if (user != null) {

            auditLogService.save(
                    action,
                    user.getUsername(),
                    user.getEmail()
            );

        }

    }

}