package com.ezzitouna.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "stock_movements")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StockMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================================
    // PRODUCT
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;


    // =========================================================
    // MOVEMENT TYPE
    // =========================================================
    // ADDED
    // SOLD
    // DAMAGED
    // RETURNED
    // ADJUSTED
    // =========================================================

    @Column(nullable = false)
    private String type;


    // =========================================================
    // QUANTITY
    // =========================================================
    // Positive for ADDED / RETURNED
    // Negative for SOLD / DAMAGED
    // =========================================================

    @Column(nullable = false)
    private Integer quantity;


    // =========================================================
    // STOCK AFTER MOVEMENT
    // =========================================================

    @Column(name = "stock_after", nullable = false)
    private Integer stockAfter;


    // =========================================================
    // REASON
    // =========================================================

    @Column(length = 500)
    private String reason;


    // =========================================================
    // DATE
    // =========================================================

    @Column(name = "movement_date", nullable = false)
    private LocalDateTime movementDate;


    // =========================================================
    // ADMIN WHO MADE THE MOVEMENT
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id")
    private User admin;


    // =========================================================
    // PRE PERSIST
    // =========================================================

    @PrePersist
    protected void onCreate() {

        if (movementDate == null) {

            movementDate = LocalDateTime.now();

        }

    }

}