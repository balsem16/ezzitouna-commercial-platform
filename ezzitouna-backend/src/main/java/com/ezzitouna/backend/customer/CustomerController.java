package com.ezzitouna.backend.customer;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Compte client.
 *   POST /customer/auth/register   public
 *   POST /customer/auth/login      public
 *   GET  /customer/me              client connecté
 *   PUT  /customer/me
 *   PUT  /customer/password        { currentPassword, newPassword }
 *   GET  /customer/orders
 *   POST /customer/orders/{reference}/cancel   { reason }
 */
@RestController
@RequestMapping("/customer")
public class CustomerController {

    private final CustomerService service;

    public CustomerController(CustomerService service) {
        this.service = service;
    }

    @PostMapping("/auth/register")
    public Map<String, Object> register(@RequestBody Map<String, String> body) {
        return service.register(body);
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body, HttpServletRequest http) {
        return service.login(body.get("email"), body.get("password"), http.getRemoteAddr());
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return service.profile();
    }

    @PutMapping("/me")
    public Map<String, Object> update(@RequestBody Map<String, String> body) {
        return service.update(body);
    }

    @PutMapping("/password")
    public Map<String, String> password(@RequestBody Map<String, String> body) {
        service.changePassword(body.get("currentPassword"), body.get("newPassword"));
        return Map.of("message", "Mot de passe modifié.");
    }

    @GetMapping("/orders")
    public List<Map<String, Object>> orders() {
        return service.myOrders();
    }

    @PostMapping("/orders/{reference}/cancel")
    public Object cancel(@PathVariable String reference, @RequestBody(required = false) Map<String, String> body) {
        return service.cancel(reference, body == null ? null : body.get("reason"));
    }
}
