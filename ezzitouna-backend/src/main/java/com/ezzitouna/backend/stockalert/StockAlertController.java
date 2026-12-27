package com.ezzitouna.backend.stockalert;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 *   POST /stock-alerts          public : { productId, email }
 *   GET  /admin/stock-alerts    admin  : demandes en attente par produit
 */
@RestController
public class StockAlertController {

    private final StockAlertService service;

    public StockAlertController(StockAlertService service) {
        this.service = service;
    }

    @PostMapping("/stock-alerts")
    public ResponseEntity<Map<String, String>> subscribe(@RequestBody Map<String, Object> body) {
        Object pid = body.get("productId");
        Long productId = null;
        try {
            if (pid != null) productId = Long.valueOf(String.valueOf(pid));
        } catch (NumberFormatException ignored) {
            // productId reste null -> 400
        }
        service.subscribe(productId, body.get("email") == null ? null : String.valueOf(body.get("email")));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "C'est noté : nous vous écrirons dès son retour."));
    }

    @GetMapping("/admin/stock-alerts")
    public Map<String, Object> pending() {
        return service.pendingSummary();
    }
}
