package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.service.ReviewService;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Modération des avis (admin) :
 *   GET    /admin/reviews                 tous les avis, visibles ou masqués
 *   PUT    /admin/reviews/{id}/approved   { "approved": false } pour masquer
 *   DELETE /admin/reviews/{id}
 * (/admin/** est réservé aux administrateurs : voir SecurityConfig)
 */
@RestController
@RequestMapping("/admin/reviews")
public class ReviewAdminController {

    private final ReviewService service;

    public ReviewAdminController(ReviewService service) {
        this.service = service;
    }

    @GetMapping
    public List<Map<String, Object>> all() {
        return service.allForAdmin();
    }

    @PutMapping("/{id}/approved")
    public Map<String, Object> approved(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        return service.setApproved(id, body == null || !Boolean.FALSE.equals(body.get("approved")));
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteReview(id);
    }
}
