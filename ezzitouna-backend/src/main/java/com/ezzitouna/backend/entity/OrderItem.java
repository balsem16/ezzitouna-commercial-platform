package com.ezzitouna.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.ezzitouna.backend.util.PriceUtils;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "order_items")

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    private Integer quantity;


    // =========================================================
    // PRIX UNITAIRE AU MOMENT DE LA COMMANDE
    // =========================================================
    // Si le prix du produit change plus tard, la commande
    // garde le prix payé par le client.
    // =========================================================

    @Column(name = "unit_price")
    private Double unitPrice;


    // Nom du produit au moment de la commande
    @Column(name = "product_name")
    private String productName;


    @JsonIgnore
    @ManyToOne
    @JoinColumn(
            name = "order_id",
            nullable = false
    )
    private Order order;


    @ManyToOne
    @JoinColumn(
            name = "product_id",
            nullable = false
    )
    private Product product;


    // =========================================================
    // TOTAL DE LA LIGNE (calculé, non stocké)
    // =========================================================

    @JsonProperty("lineTotal")
    public Double getLineTotal() {

        double price = unitPrice != null
                ? unitPrice
                : (product != null && product.getPrice() != null ? product.getPrice() : 0.0);

        int qty = quantity == null ? 0 : quantity;

        return PriceUtils.round(price * qty);
    }

}
