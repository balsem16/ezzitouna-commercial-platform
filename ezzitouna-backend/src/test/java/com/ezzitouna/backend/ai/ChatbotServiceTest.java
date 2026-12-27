package com.ezzitouna.backend.ai;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Le modèle est entraîné dans le constructeur : pas besoin de base de données. */
class ChatbotServiceTest {

    private final ChatbotService bot = new ChatbotService(null, null, null, null);

    @Test
    void intentionsFrancais() {
        assertEquals("DELIVERY", bot.classify("vous livrez à Gabès ?").getKey());
        assertEquals("TRACK", bot.classify("où est ma commande").getKey());
        assertEquals("HOW_ORDER", bot.classify("comment commander").getKey());
        assertEquals("CANCEL", bot.classify("je veux annuler").getKey());
    }

    @Test
    void intentionsDarija() {
        assertEquals("PAYMENT", bot.classify("kifech nkhalles").getKey());
        assertEquals("GREETING", bot.classify("aslema").getKey());
        assertEquals("CONTACT", bot.classify("nheb nkallem 3abd").getKey());
    }

    @Test
    void texteSansSensNonDevine() {
        Map.Entry<String, Double> r = bot.classify("blablabla xyz");
        assertEquals("UNKNOWN", r.getKey());
        assertEquals(0.0, r.getValue().doubleValue());
    }

    @Test
    void referenceDeCommandeNormalisee() {
        assertEquals("EZ-261209-7KQ2M", ChatbotService.normalizeRef("ez2612097kq2m"));
    }

    @Test
    void exactitudeLeaveOneOut() {
        double acc = ((Number) bot.evaluate().get("accuracy")).doubleValue();
        assertTrue(acc >= 0.7, "exactitude trop basse : " + acc);
    }
}
