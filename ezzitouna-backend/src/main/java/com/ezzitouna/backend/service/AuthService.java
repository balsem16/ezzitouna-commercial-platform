package com.ezzitouna.backend.service;

import com.ezzitouna.backend.auth.LoginAttemptService;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.UserRepository;
import com.ezzitouna.backend.security.JwtService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository repository;

    private final JwtService jwtService;

    private final PasswordEncoder passwordEncoder;

    private final LoginAttemptService attempts;


    public AuthService(UserRepository repository,
                       JwtService jwtService,
                       PasswordEncoder passwordEncoder,
                       LoginAttemptService attempts) {

        this.repository = repository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.attempts = attempts;
    }

    public String login(String email, String password) {
        return login(email, password, null);
    }


    // ==========================
    // LOGIN
    // ==========================

    public String login(String email, String password, String ip) {

        // Bloqué après trop d'essais (anti brute-force)
        attempts.checkAllowed(email, ip);

        // Même message pour un email ou un mot de passe faux :
        // on ne révèle pas quels emails existent.
        User user = repository.findByEmail(email == null ? "" : email.trim()).orElse(null);

        if (user == null || password == null || !passwordEncoder.matches(password, user.getPassword())) {
            attempts.failed(email, ip);
            int left = attempts.remaining(email);
            throw new RuntimeException(left <= 2 && left > 0
                    ? "Email ou mot de passe incorrect. Encore " + left + " essai" + (left > 1 ? "s" : "") + " avant blocage de 15 minutes."
                    : "Email ou mot de passe incorrect");
        }

        attempts.succeeded(email, ip);

        // Un compte désactivé ne peut plus se connecter
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new RuntimeException(
                    "Votre compte est désactivé. Contactez le super administrateur."
            );
        }

        return jwtService.generateToken(
                user.getEmail(),
                user.getRole()
        );
    }
}
