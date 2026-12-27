package com.ezzitouna.backend.coupon;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class CouponServiceTest {

    private static Coupon coupon(String type, double value) {
        Coupon c = new Coupon();
        c.setCode("AID2026");
        c.setType(type);
        c.setValue(value);
        c.setActive(true);
        c.setMinSubtotal(0.0);
        c.setMaxUses(0);
        c.setUsedCount(0);
        return c;
    }

    @Test
    void pourcentage() {
        assertEquals(6.0, CouponService.discount(coupon("PERCENT", 10), 60));
    }

    @Test
    void montantFixeJamaisPlusQueLeSousTotal() {
        assertEquals(60.0, CouponService.discount(coupon("FIXED", 100), 60));
        assertEquals(5.0, CouponService.discount(coupon("FIXED", 5), 60));
    }

    @Test
    void codeInconnuOuDesactive() {
        assertNotNull(CouponService.problem(null, 50, LocalDateTime.now()));
        Coupon c = coupon("PERCENT", 10);
        c.setActive(false);
        assertNotNull(CouponService.problem(c, 50, LocalDateTime.now()));
    }

    @Test
    void minimumDAchat() {
        Coupon c = coupon("PERCENT", 10);
        c.setMinSubtotal(50.0);
        assertNotNull(CouponService.problem(c, 40, LocalDateTime.now()));
        assertNull(CouponService.problem(c, 50, LocalDateTime.now()));
    }

    @Test
    void datesEtNombreDUtilisations() {
        LocalDateTime now = LocalDateTime.now();
        Coupon c = coupon("PERCENT", 10);
        c.setEndsAt(now.minusDays(1));
        assertTrue(CouponService.problem(c, 50, now).contains("expiré"));

        c = coupon("PERCENT", 10);
        c.setStartsAt(now.plusDays(1));
        assertNotNull(CouponService.problem(c, 50, now));

        c = coupon("PERCENT", 10);
        c.setMaxUses(2);
        c.setUsedCount(2);
        assertNotNull(CouponService.problem(c, 50, now));
    }

    @Test
    void codeNormalise() {
        assertEquals("AID26", CouponService.normalize(" aid 26 "));
        assertNull(CouponService.normalize("   "));
    }
}
