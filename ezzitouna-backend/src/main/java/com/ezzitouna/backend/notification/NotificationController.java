package com.ezzitouna.backend.notification;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Notifications de l'espace admin.
 *   GET    /notifications?limit=30
 *   GET    /notifications/summary?lastSeenId=12
 *   DELETE /notifications/{id}
 */
@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Notification> latest(@RequestParam(defaultValue = "30") int limit) {
        return service.latest(limit);
    }

    @GetMapping("/summary")
    public Map<String, Object> summary(@RequestParam(required = false) Long lastSeenId) {
        return service.summary(lastSeenId);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
