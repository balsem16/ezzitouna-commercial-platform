package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.auth.PasswordResetService;
import com.ezzitouna.backend.dto.AuthResponse;
import com.ezzitouna.backend.dto.LoginRequest;
import com.ezzitouna.backend.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 *   POST /auth/login    { email, password }
 *   POST /auth/forgot   { email }            -> email avec un lien (30 min)
 *   POST /auth/reset    { token, password }
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService resetService;

    public AuthController(AuthService authService, PasswordResetService resetService) {
        this.authService = authService;
        this.resetService = resetService;
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {

        String token = authService.login(request.getEmail(), request.getPassword(), http.getRemoteAddr());

        return new AuthResponse("Connecté avec succès", token);
    }

    @PostMapping("/forgot")
    public Map<String, String> forgot(@RequestBody Map<String, String> body) {

        resetService.requestReset(body == null ? null : body.get("email"));

        return Map.of("message", "Si un compte existe avec cet email, un lien vient d'être envoyé. Pensez à vérifier les spams.");
    }

    @PostMapping("/reset")
    public Map<String, String> reset(@RequestBody Map<String, String> body) {

        resetService.reset(body == null ? null : body.get("token"), body == null ? null : body.get("password"));

        return Map.of("message", "Mot de passe modifié. Vous pouvez vous connecter.");
    }
}
