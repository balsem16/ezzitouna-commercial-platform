package com.ezzitouna.backend.account;

import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.UserRepository;
import com.ezzitouna.backend.service.AuditLogService;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Compte de l'admin connecté.
 *   GET /account/me
 *   PUT /account/password  { currentPassword, newPassword }
 */
@RestController
@RequestMapping("/account")
public class AccountController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public AccountController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    private User current() {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        if (auth == null) {
            throw new RuntimeException("Utilisateur non authentifié.");
        }

        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable."));
    }

    @GetMapping("/me")
    public Map<String, Object> me() {

        User u = current();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("username", u.getUsername());
        m.put("email", u.getEmail());
        m.put("role", u.getRole());
        m.put("active", u.getActive());
        return m;
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(@RequestBody Map<String, String> body) {

        User u = current();

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");

        if (currentPassword == null || !passwordEncoder.matches(currentPassword, u.getPassword())) {
            throw new RuntimeException("Le mot de passe actuel est incorrect.");
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new RuntimeException("Le nouveau mot de passe doit contenir au moins 8 caractères.");
        }

        if (!newPassword.matches(".*\\d.*") || !newPassword.matches(".*[A-Za-z].*")) {
            throw new RuntimeException("Le nouveau mot de passe doit contenir des lettres et des chiffres.");
        }

        if (passwordEncoder.matches(newPassword, u.getPassword())) {
            throw new RuntimeException("Le nouveau mot de passe doit être différent de l'ancien.");
        }

        u.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(u);

        auditLogService.save("CHANGE_OWN_PASSWORD", u.getUsername(), u.getEmail());

        return Map.of("message", "Mot de passe modifié.");
    }
}
