package com.ezzitouna.backend.coupon;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/** Code promo utilisable au moment de la commande. */
@Entity
@Table(name = "coupons")
@Getter
@Setter
@NoArgsConstructor
public class Coupon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Code saisi par le client (en majuscules) */
    @Column(length = 40, nullable = false, unique = true)
    private String code;

    /** PERCENT (pourcentage) ou FIXED (montant en DT) */
    @Column(length = 10, nullable = false)
    private String type = "PERCENT";

    @Column(name = "discount_value", nullable = false)
    private Double value = 0.0;

    /** Sous-total minimum pour utiliser le code (0 = aucun) */
    @Column(name = "min_subtotal")
    private Double minSubtotal = 0.0;

    @Column(name = "starts_at")
    private LocalDateTime startsAt;

    @Column(name = "ends_at")
    private LocalDateTime endsAt;

    /** Nombre max d'utilisations (0 = illimité) */
    @Column(name = "max_uses")
    private Integer maxUses = 0;

    @Column(name = "used_count")
    private Integer usedCount = 0;

    private Boolean active = true;

    @Column(length = 200)
    private String description;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
