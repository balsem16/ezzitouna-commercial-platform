package com.ezzitouna.backend.purchase;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Achats (réservé aux administrateurs, voir SecurityConfig « /admin/** ») :
 *   /admin/suppliers                 fournisseurs
 *   /admin/purchases                 bons d'achat
 *   /admin/purchases/suggestions     quantités à commander proposées par l'IA
 */
@RestController
@RequestMapping("/admin")
public class PurchaseController {

    private final PurchaseService service;

    public PurchaseController(PurchaseService service) {
        this.service = service;
    }

    // ---------------- fournisseurs ----------------

    @GetMapping("/suppliers")
    public List<Map<String, Object>> suppliers() {
        return service.suppliers();
    }

    @PostMapping("/suppliers")
    public Map<String, Object> createSupplier(@RequestBody Map<String, Object> body) {
        return service.saveSupplier(null, body);
    }

    @PutMapping("/suppliers/{id}")
    public Map<String, Object> updateSupplier(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return service.saveSupplier(id, body);
    }

    @DeleteMapping("/suppliers/{id}")
    public ResponseEntity<Void> deleteSupplier(@PathVariable Long id) {
        service.deleteSupplier(id);
        return ResponseEntity.noContent().build();
    }

    // ---------------- bons d'achat ----------------

    @GetMapping("/purchases")
    public List<Map<String, Object>> purchases() {
        return service.orders();
    }

    @GetMapping("/purchases/suggestions")
    public Map<String, Object> suggestions() {
        return service.suggestions();
    }

    @PostMapping("/purchases")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return service.create(body);
    }

    @PutMapping("/purchases/{id}")
    public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return service.update(id, body);
    }

    @PostMapping("/purchases/{id}/send")
    public Map<String, Object> send(@PathVariable Long id) {
        return service.send(id);
    }

    @PostMapping("/purchases/{id}/receive")
    public Map<String, Object> receive(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return service.receive(id, body);
    }

    @PostMapping("/purchases/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable Long id) {
        return service.cancel(id);
    }

    @DeleteMapping("/purchases/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
