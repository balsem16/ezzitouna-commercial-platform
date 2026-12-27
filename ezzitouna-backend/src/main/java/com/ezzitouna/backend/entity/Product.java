package com.ezzitouna.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "products")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private String description;

    // =========================
    // ORIGINAL PRICE
    // =========================

    private Double price;

    private String image;

    private String reference;

    private Integer quantity;

    private Boolean available;

    // =========================
    // CATEGORY
    // =========================

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    // =========================
    // PROMOTION
    // =========================

    private Double promotionPercentage;

    private Double promotionPrice;

    private LocalDateTime promotionStartDate;

    private LocalDateTime promotionEndDate;

    private Boolean promotionActive;
}