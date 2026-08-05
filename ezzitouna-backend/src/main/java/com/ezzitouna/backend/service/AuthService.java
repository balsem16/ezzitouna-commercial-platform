package com.ezzitouna.backend.service;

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

    public AuthService(UserRepository repository,
                       JwtService jwtService,
                       PasswordEncoder passwordEncoder) {

        this.repository = repository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    // ==========================
    // LOGIN
    // ==========================
    public String login(String email, String password) {

        User user = repository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("Email incorrect"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Mot de passe incorrect");
        }

        // ===== DEBUG =====
        System.out.println("====================================");
        System.out.println("EMAIL DATABASE : " + user.getEmail());
        System.out.println("ROLE DATABASE  : " + user.getRole());
        System.out.println("====================================");

        return jwtService.generateToken(
                user.getEmail(),
                user.getRole()
        );
    }
}