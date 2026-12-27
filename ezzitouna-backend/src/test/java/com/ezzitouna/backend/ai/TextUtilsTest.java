package com.ezzitouna.backend.ai;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class TextUtilsTest {

    @Test
    void normaliseAccentsEtPonctuation() {
        assertEquals("epicerie fine", TextUtils.normalize("Épicerie   FINE !"));
    }

    @Test
    void synonymesDarijaEtAnglais() {
        assertEquals(List.of("huile", "olive"), TextUtils.tokens("zit zitoun"));
        assertEquals(List.of("huile"), TextUtils.tokens("oil"));
        assertEquals(List.of("savon"), TextUtils.tokens("les savons"));
    }

    @Test
    void levenshtein() {
        assertEquals(1, TextUtils.levenshtein("savn", "savon", 2));
        assertEquals(0, TextUtils.levenshtein("huile", "huile", 2));
        assertTrue(TextUtils.levenshtein("lampe", "harissa", 2) > 2);
    }

    @Test
    void detectionDarija() {
        assertTrue(TextUtils.looksDarija("9adech soum el zit"));
        assertTrue(TextUtils.looksDarija("famma livraison l sfax ?"));
        assertFalse(TextUtils.looksDarija("Avez-vous de l'huile d'olive ?"));
    }
}
