package com.ezzitouna.backend.ai;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AnomalyAndPricingTest {

    @Test
    void mediane() {
        assertEquals(2.0, AnomalyService.median(List.of(3.0, 1.0, 2.0)));
        assertEquals(2.5, AnomalyService.median(List.of(1.0, 2.0, 3.0, 4.0)));
    }

    @Test
    void zScoreRobuste() {
        assertEquals(0.0, AnomalyService.robustZ(5, 5, 1));
        assertTrue(AnomalyService.robustZ(20, 5, 1) > AnomalyService.Z_LIMIT);
        assertEquals(0.0, AnomalyService.robustZ(20, 5, 0), "MAD nul : pas de division par zéro");
    }

    @Test
    void remiseSelonLaCouverture() {
        assertEquals(10, PricingService.suggestedDiscount(100, 5));
        assertEquals(15, PricingService.suggestedDiscount(130, 5));
        assertEquals(20, PricingService.suggestedDiscount(50, 30));
        assertEquals(30, PricingService.suggestedDiscount(400, 5));
    }
}
