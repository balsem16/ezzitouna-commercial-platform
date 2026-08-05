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


        if (quantity == null || quantity <= 0) {

            throw new RuntimeException(
                    "Quantity must be greater than 0."
            );

        }


        String movementType =
                type.trim().toUpperCase();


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
                                        "Product not found: "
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


        if (movementType.equals("ADDED")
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
                    "Stock cannot be negative."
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

