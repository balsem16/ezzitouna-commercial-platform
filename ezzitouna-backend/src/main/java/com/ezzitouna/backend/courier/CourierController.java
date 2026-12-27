package com.ezzitouna.backend.courier;

import com.ezzitouna.backend.entity.Order;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class CourierController {

    private final CourierService service;

    public CourierController(CourierService service) {
        this.service = service;
    }

    // ---------------- admin ----------------

    @GetMapping("/couriers")
    public List<Map<String, Object>> all() {
        return service.all();
    }

    @PostMapping("/couriers")
    public Courier create(@RequestBody Courier c) {
        return service.save(null, c);
    }

    @PutMapping("/couriers/{id}")
    public Courier update(@PathVariable Long id, @RequestBody Courier c) {
        return service.save(id, c);
    }

    @PostMapping("/couriers/{id}/new-link")
    public Courier newLink(@PathVariable Long id) {
        return service.regenerateToken(id);
    }

    @DeleteMapping("/couriers/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    /** { "courierId": 3 } ou { "courierId": null } pour retirer */
    @PutMapping("/orders/{id}/courier")
    public Order assign(@PathVariable Long id, @RequestBody Map<String, Long> body) {
        return service.assign(id, body == null ? null : body.get("courierId"));
    }

    // ---------------- page publique du livreur ----------------

    @GetMapping("/delivery/{token}")
    public Map<String, Object> deliveries(@PathVariable String token) {
        return service.deliveries(token);
    }

    @PostMapping("/delivery/{token}/orders/{orderId}/delivered")
    public Map<String, Object> delivered(@PathVariable String token, @PathVariable Long orderId) {
        return service.markDelivered(token, orderId);
    }

    @PostMapping("/delivery/{token}/orders/{orderId}/problem")
    public Map<String, Object> problem(@PathVariable String token, @PathVariable Long orderId,
                                       @RequestBody Map<String, String> body) {
        return service.reportProblem(token, orderId, body == null ? null : body.get("problem"));
    }
}
