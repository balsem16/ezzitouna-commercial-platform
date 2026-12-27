package com.ezzitouna.backend.util;

import com.ezzitouna.backend.entity.Product;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class PriceUtilsTest {

    private static Product product(double price, Double promo, LocalDateTime start, LocalDateTime end) {
        Product p = new Product();
        p.setPrice(price);
        p.setPromotionPrice(promo);
        p.setPromotionStartDate(start);
        p.setPromotionEndDate(end);
        p.setPromotionActive(promo != null);
        return p;
    }

    @Test
    void prixNormalSansPromotion() {
        Product p = product(25.0, null, null, null);
        assertEquals(25.0, PriceUtils.effectivePrice(p, LocalDateTime.now()));
        assertFalse(PriceUtils.isPromotionActive(p, LocalDateTime.now()));
    }

    @Test
    void prixPromoPendantLaPeriode() {
        LocalDateTime now = LocalDateTime.now();
        Product p = product(25.0, 20.0, now.minusDays(1), now.plusDays(1));
        assertTrue(PriceUtils.isPromotionActive(p, now));
        assertEquals(20.0, PriceUtils.effectivePrice(p, now));
    }

    @Test
    void promoExpireeRevientAuPrixNormal() {
        LocalDateTime now = LocalDateTime.now();
        Product p = product(25.0, 20.0, now.minusDays(10), now.minusDays(1));
        assertEquals(25.0, PriceUtils.effectivePrice(p, now));
    }

    @Test
    void arrondiAuMillime() {
        assertEquals(1.235, PriceUtils.round(1.2345));
        assertEquals(0.1, PriceUtils.round(0.1));
    }
}
