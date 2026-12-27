package com.ezzitouna.backend.util;

import com.ezzitouna.backend.entity.Product;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

/**
 * Règles de prix partagées (panier, devis, commande).
 * Le serveur est la seule source de vérité pour les prix.
 */
public final class PriceUtils {

    private PriceUtils() {
    }

    /**
     * Une promotion est active si elle est activée et que
     * la date actuelle est comprise entre début et fin.
     */
    public static boolean isPromotionActive(Product product, LocalDateTime now) {

        if (product == null
                || !Boolean.TRUE.equals(product.getPromotionActive())
                || product.getPromotionStartDate() == null
                || product.getPromotionEndDate() == null
                || product.getPromotionPrice() == null) {
            return false;
        }

        return !now.isBefore(product.getPromotionStartDate())
                && !now.isAfter(product.getPromotionEndDate());
    }

    /**
     * Prix unitaire réellement payé par le client.
     */
    public static double effectivePrice(Product product, LocalDateTime now) {

        if (isPromotionActive(product, now)) {
            return round(product.getPromotionPrice());
        }

        return round(product.getPrice() == null ? 0.0 : product.getPrice());
    }

    /**
     * Arrondi monétaire à 3 décimales (millimes - Dinar tunisien).
     */
    public static double round(double value) {

        return BigDecimal.valueOf(value)
                .setScale(3, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
