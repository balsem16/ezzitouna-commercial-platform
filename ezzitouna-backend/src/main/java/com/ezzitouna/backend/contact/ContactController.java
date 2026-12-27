package com.ezzitouna.backend.contact;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 *   POST   /contact                 public : envoyer un message
 *   GET    /contact                 admin  : liste
 *   GET    /contact/unread-count    admin
 *   PUT    /contact/{id}/read       admin  : { "read": true }
 *   POST   /contact/{id}/reply      admin  : { "message": "..." } -> email au client
 *   GET    /contact/mail-status     admin  : { configured, from }
 *   DELETE /contact/{id}            admin
 */
@RestController
@RequestMapping("/contact")
public class ContactController {

    private final ContactService service;

    public ContactController(ContactService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> send(@RequestBody Map<String, String> body) {

        ContactMessage m = service.create(body);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", m.getId(),
                "message", "Merci, votre message a bien été envoyé."
        ));
    }

    @GetMapping
    public List<ContactMessage> all() {
        return service.all();
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unread() {
        return Map.of("unread", service.unreadCount());
    }

    @PutMapping("/{id}/read")
    public ContactMessage read(@PathVariable Long id, @RequestBody(required = false) Map<String, Boolean> body) {
        boolean read = body == null || body.get("read") == null || body.get("read");
        return service.markRead(id, read);
    }

    @PostMapping("/{id}/reply")
    public ContactMessage reply(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.reply(id, body.get("message"));
    }

    @GetMapping("/mail-status")
    public Map<String, Object> mailStatus() {
        return service.mailStatus();
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
