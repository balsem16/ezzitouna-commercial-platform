package com.ezzitouna.backend.auth;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Anti brute-force : après 5 mots de passe faux pour un même email
 * (ou 20 depuis une même adresse IP), la connexion est bloquée 15 minutes.
 * En mémoire : remis à zéro au redémarrage du serveur.
 */
@Service
public class LoginAttemptService {

    static final int MAX_PER_EMAIL = 5;
    static final int MAX_PER_IP = 20;
    static final Duration LOCK = Duration.ofMinutes(15);

    private record Entry(int failures, Instant first, Instant lockedUntil) {}

    private final Map<String, Entry> byKey = new ConcurrentHashMap<>();

    private static String emailKey(String email) {
        return "e:" + (email == null ? "" : email.trim().toLowerCase());
    }

    private static String ipKey(String ip) {
        return "i:" + (ip == null ? "?" : ip);
    }

    /** Lève une erreur si la connexion est bloquée. */
    public void checkAllowed(String email, String ip) {
        Instant now = Instant.now();
        for (String key : new String[]{emailKey(email), ipKey(ip)}) {
            Entry e = byKey.get(key);
            if (e != null && e.lockedUntil() != null && now.isBefore(e.lockedUntil())) {
                long min = Math.max(1, Duration.between(now, e.lockedUntil()).toMinutes() + 1);
                throw new RuntimeException("Trop de tentatives. Réessayez dans " + min + " minute" + (min > 1 ? "s" : "")
                        + " ou utilisez « Mot de passe oublié ».");
            }
        }
    }

    public void failed(String email, String ip) {
        record(emailKey(email), MAX_PER_EMAIL);
        record(ipKey(ip), MAX_PER_IP);
    }

    private void record(String key, int max) {
        Instant now = Instant.now();
        byKey.compute(key, (k, e) -> {
            if (e == null || Duration.between(e.first(), now).compareTo(LOCK) > 0) {
                e = new Entry(0, now, null);
            }
            int n = e.failures() + 1;
            return new Entry(n, e.first(), n >= max ? now.plus(LOCK) : null);
        });
        if (byKey.size() > 10_000) {
            byKey.entrySet().removeIf(en -> Duration.between(en.getValue().first(), now).compareTo(LOCK.multipliedBy(2)) > 0);
        }
    }

    public void succeeded(String email, String ip) {
        byKey.remove(emailKey(email));
    }

    public void reset(String email) {
        byKey.remove(emailKey(email));
    }

    /** Tentatives restantes avant blocage (pour le message d'erreur). */
    public int remaining(String email) {
        Entry e = byKey.get(emailKey(email));
        return e == null ? MAX_PER_EMAIL : Math.max(0, MAX_PER_EMAIL - e.failures());
    }
}
