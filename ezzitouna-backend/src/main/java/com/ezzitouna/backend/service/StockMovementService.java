package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.StockMovement;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.StockMovementRepository;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StockMovementService {

    private final StockMovementRepository repository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;


    public StockMovementService(
            StockMovementRepository repository,
            ProductRepository productRepository,
            UserRepository userRepository
    ) {

        this.repository = repository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;

    }


// =========================================================
// GET ALL HISTORY
// =========================================================

    public List<StockMovement> getAllMovements() {

        return repository.findAllByOrderByMovementDateDesc();

    }


// =========================================================
// GET HISTORY BY PRODUCT
// =========================================================

    public List<StockMovement> getMovementsByProduct(
            Long productId
    ) {

        return repository
                .findByProductIdOrderByMovementDateDesc(productId);

    }


// =========================================================
// ADD STOCK MOVEMENT
// =========================================================

    @Transactional
    public StockMovement addMovement(
            Long productId,
            String type,
            Integer quantity,
            String reason
    ) {

        if (productId == null) {

            throw new RuntimeException(
                    "Product ID is required."
            );

        }


        if (type == null || type.isBlank()) {

            throw new RuntimeException(
                    "Stock movement type is required."
            );

        }


        String movementType =
                type.trim().toUpperCase();

        // ADJUSTED = inventaire : la quantité est le stock réel compté (0 accepté)
        if (quantity == null || quantity < 0 || (quantity == 0 && !movementType.equals("ADJUSTED"))) {
            throw new RuntimeException(
                    "La quantité doit être supérieure à 0."
            );
        }


        // =====================================================
        // VALID TYPES
        // =====================================================

        if (!movementType.equals("ADDED")
                && !movementType.equals("SOLD")
                && !movementType.equals("DAMAGED")
                && !movementType.equals("RETURNED")
                && !movementType.equals("ADJUSTED")) {

            throw new RuntimeException(
                    "Invalid stock movement type: "
                            + movementType
            );

        }


        // =====================================================
        // GET PRODUCT
        // =====================================================

        Product product =
                productRepository
                        .findById(productId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Produit introuvable : "
                                                + productId
                                )
                        );


        // =====================================================
        // GET CURRENT STOCK
        // Product uses "quantity" as current stock
        // =====================================================

        Integer currentStock =
                product.getQuantity();


        if (currentStock == null) {

            currentStock = 0;

        }


        // =====================================================
        // CALCULATE MOVEMENT
        // =====================================================

        int movementQuantity;


        if (movementType.equals("ADJUSTED")) {
            movementQuantity = quantity - currentStock;
        }
        else if (movementType.equals("ADDED")
                || movementType.equals("RETURNED")) {

            movementQuantity = quantity;

        }
        else {

            movementQuantity = -quantity;

        }


        // =====================================================
        // CALCULATE NEW STOCK
        // =====================================================

        int newStock =
                currentStock + movementQuantity;


        if (newStock < 0) {

            throw new RuntimeException(
                    "Stock insuffisant : il reste " + currentStock + " unité(s)."
            );

        }


        // =====================================================
        // UPDATE PRODUCT QUANTITY
        // =====================================================

        product.setQuantity(newStock);

        productRepository.save(product);


        // =====================================================
        // CREATE STOCK MOVEMENT
        // =====================================================

        StockMovement movement =
                new StockMovement();

        movement.setProduct(product);

        movement.setType(movementType);

        movement.setQuantity(movementQuantity);

        movement.setStockAfter(newStock);

        movement.setReason(
                reason == null
                        ? null
                        : reason.trim()
        );


        // =====================================================
        // CURRENT ADMIN
        // =====================================================

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();


        if (authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equals(
                authentication.getPrincipal()
        )) {

            String email =
                    authentication.getName();

            User admin =
                    userRepository
                            .findByEmail(email)
                            .orElse(null);

            movement.setAdmin(admin);

        }


        // =====================================================
        // SAVE MOVEMENT
        // =====================================================

        return repository.save(movement);

    }


// =========================================================
// DELETE MOVEMENT
// =========================================================

    /** Vue JSON d'un mouvement (sans objets Hibernate). */
    public static java.util.Map<String, Object> view(StockMovement m) {
        java.util.Map<String, Object> v = new java.util.LinkedHashMap<>();
        v.put("id", m.getId());
        v.put("type", m.getType());
        v.put("quantity", m.getQuantity());
        v.put("stockAfter", m.getStockAfter());
        v.put("reason", m.getReason());
        v.put("movementDate", m.getMovementDate());
        v.put("productId", m.getProduct() != null ? m.getProduct().getId() : null);
        v.put("productName", m.getProduct() != null ? m.getProduct().getName() : null);
        v.put("productReference", m.getProduct() != null ? m.getProduct().getReference() : null);
        v.put("adminName", m.getAdmin() != null ? m.getAdmin().getUsername() : null);
        return v;
    }

    @Transactional
    public void deleteMovement(Long id) {

        if (!repository.existsById(id)) {

            throw new RuntimeException(
                    "Stock movement not found: " + id
            );

        }

        repository.deleteById(id);

    }

}

