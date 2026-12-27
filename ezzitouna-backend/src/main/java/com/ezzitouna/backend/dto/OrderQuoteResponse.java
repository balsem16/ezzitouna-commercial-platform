package com.ezzitouna.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/**
 * Devis calculé par le serveur : lignes, sous-total,
 * frais de livraison et total.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class OrderQuoteResponse {

    /** Remise du code promo */
    private double discount;

    private String couponCode;

    /** Message à afficher (code appliqué / refusé) */
    private String couponMessage;

    private boolean couponValid;

    private List<Line> lines = new ArrayList<>();

    private double subtotal;

    private double shippingFee;

    private double total;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Line {

        private Long productId;

        private String productName;

        private String image;

        private int quantity;

        private double unitPrice;

        private double originalPrice;

        private boolean promotion;

        private double lineTotal;

        private int stockAvailable;
    }
}
