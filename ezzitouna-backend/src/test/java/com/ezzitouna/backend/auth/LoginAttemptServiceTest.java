package com.ezzitouna.backend.auth;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LoginAttemptServiceTest {

    @Test
    void bloqueApresCinqEchecs() {
        LoginAttemptService s = new LoginAttemptService();
        for (int i = 0; i < LoginAttemptService.MAX_PER_EMAIL; i++) {
            assertDoesNotThrow(() -> s.checkAllowed("admin@ezz.tn", "1.1.1.1"));
            s.failed("admin@ezz.tn", "1.1.1.1");
        }
        RuntimeException e = assertThrows(RuntimeException.class, () -> s.checkAllowed("ADMIN@ezz.tn", "2.2.2.2"));
        assertTrue(e.getMessage().contains("Trop de tentatives"));
    }

    @Test
    void reussiteRemetAZero() {
        LoginAttemptService s = new LoginAttemptService();
        s.failed("a@b.tn", "1.1.1.1");
        s.failed("a@b.tn", "1.1.1.1");
        assertEquals(3, s.remaining("a@b.tn"));
        s.succeeded("a@b.tn", "1.1.1.1");
        assertEquals(LoginAttemptService.MAX_PER_EMAIL, s.remaining("a@b.tn"));
    }

    @Test
    void hashDuJetonStable() {
        assertEquals(PasswordResetService.hash("abc"), PasswordResetService.hash("abc"));
        assertEquals(64, PasswordResetService.hash("abc").length());
        assertNotEquals(PasswordResetService.hash("abc"), PasswordResetService.hash("abd"));
    }
}
