package com.ezzitouna.backend.stockalert;

import com.ezzitouna.backend.entity.Product;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/** Demande « Prévenez-moi » d'un client pour un produit en rupture. */
@Entity
@Table(name = "stock_alerts", indexes = @Index(name = "idx_stock_alert_pending", columnList = "product_id, notified_at"))
@Getter
@Setter
@NoArgsConstructor
public class StockAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120, nullable = false)
    private String email;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    /** Date d'envoi de l'email (null = en attente) */
    @Column(name = "notified_at")
    private LocalDateTime notifiedAt;
}
