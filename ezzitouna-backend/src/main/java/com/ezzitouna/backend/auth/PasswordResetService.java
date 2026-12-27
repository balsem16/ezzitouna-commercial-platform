package com.ezzitouna.backend.auth;

import com.ezzitouna.backend.contact.MailService;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Mot de passe oublié :
 * 1. POST /auth/forgot { email } -> email avec un lien valable 30 min
 * 2. POST /auth/reset  { token, password }
 * La réponse de /auth/forgot est toujours la même (on ne révèle pas quels emails existent).
 */
@Service
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int VALID_MINUTES = 30;
    private static final int MAX_PER_HOUR = 3;

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder encoder;
    private final MailService mail;
    private final LoginAttemptService attempts;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public PasswordResetService(UserRepository users, PasswordResetTokenRepository tokens,
                                PasswordEncoder encoder, MailService mail, LoginAttemptService attempts) {
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
        this.mail = mail;
        this.attempts = attempts;
    }

    static String hash(String token) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Transactional
    public void requestReset(String rawEmail) {

        if (rawEmail == null || rawEmail.isBlank()) {
            throw new RuntimeException("Indiquez votre adresse email.");
        }
        if (!mail.isConfigured()) {
            throw new RuntimeException("L'envoi d'emails n'est pas configuré : demandez au super administrateur de réinitialiser votre mot de passe.");
        }

        User user = users.findByEmail(rawEmail.trim()).orElse(null);

        if (user == null || !Boolean.TRUE.equals(user.getActive())) {
            return; // même réponse pour ne rien révéler
        }
        if (tokens.countByUserIdAndExpiresAtAfter(user.getId(), LocalDateTime.now().minusMinutes(60 - VALID_MINUTES)) >= MAX_PER_HOUR) {
            return;
        }

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        PasswordResetToken t = new PasswordResetToken();
        t.setTokenHash(hash(token));
        t.setUser(user);
        t.setExpiresAt(LocalDateTime.now().plusMinutes(VALID_MINUTES));
        t.setUsed(false);
        tokens.save(t);

        String link = frontendUrl + "/reset-password?token=" + token;

        String html = MailService.layout(
                "<h2 style=\"margin:0 0 14px;font-family:Georgia,serif;font-weight:normal\">Nouveau mot de passe</h2>"
                        + "<p>Bonjour " + MailService.esc(user.getUsername()) + ",</p>"
                        + "<p>Vous avez demandé à changer le mot de passe de votre compte administrateur Ezzitouna.</p>"
                        + MailService.button(link, "Choisir un nouveau mot de passe")
                        + "<p style=\"color:#6D7262;font-size:13px\">Ce lien est valable " + VALID_MINUTES
                        + " minutes et ne marche qu'une fois. Si vous n'avez rien demandé, ignorez cet email : votre mot de passe ne change pas.</p>");

        String plain = "Bonjour " + user.getUsername() + ",\n\nPour choisir un nouveau mot de passe (lien valable "
                + VALID_MINUTES + " min) :\n" + link + "\n\nSi vous n'avez rien demandé, ignorez cet email.";

        mail.sendAsync(user.getEmail(), "Ezzitouna : changer votre mot de passe", plain, html, null);
    }

    @Transactional
    public void reset(String token, String password) {

        if (token == null || token.isBlank()) {
            throw new RuntimeException("Lien invalide.");
        }

        PasswordResetToken t = tokens.findByTokenHash(hash(token.trim()))
                .orElseThrow(() -> new RuntimeException("Lien invalide ou déjà utilisé."));

        if (Boolean.TRUE.equals(t.getUsed()) || t.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Ce lien a expiré. Refaites une demande.");
        }
        if (password == null || password.length() < 8 || !password.matches(".*[A-Za-z].*") || !password.matches(".*\\d.*")) {
            throw new RuntimeException("Le mot de passe doit faire au moins 8 caractères, avec des lettres et des chiffres.");
        }

        User user = t.getUser();
        user.setPassword(encoder.encode(password));
        users.save(user);

        tokens.invalidateAll(user.getId());
        attempts.reset(user.getEmail());
    }
}
