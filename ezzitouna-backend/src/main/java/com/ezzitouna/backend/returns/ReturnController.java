package com.ezzitouna.backend.returns;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 *   GET  /returns/track?reference=&telephone=    public : retours possibles et demandes
 *   POST /returns                                public : demande de retour
 *   /admin/returns/**                            administrateurs
 */
@RestController
public class ReturnController {

    private final ReturnService service;

    public ReturnController(ReturnService service) {
        this.service = service;
    }

    @GetMapping("/returns/track")
    public Map<String, Object> track(@RequestParam String reference, @RequestParam String telephone) {
        return service.forCustomer(reference, telephone);
    }

    @PostMapping("/returns")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> request(@RequestBody Map<String, Object> body) {
        return service.requestByCustomer(body);
    }

    @GetMapping("/admin/returns")
    public Map<String, Object> all() {
        return service.all();
    }

    @PostMapping("/admin/returns")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return service.createByAdmin(body);
    }

    @PostMapping("/admin/returns/{id}/accept")
    public Map<String, Object> accept(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return service.accept(id, body);
    }

    @PostMapping("/admin/returns/{id}/refuse")
    public Map<String, Object> refuse(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return service.refuse(id, body);
    }

    @PostMapping("/admin/returns/{id}/receive")
    public Map<String, Object> receive(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return service.receive(id, body);
    }

    @PostMapping("/admin/returns/{id}/close")
    public Map<String, Object> close(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return service.close(id, body);
    }
}
