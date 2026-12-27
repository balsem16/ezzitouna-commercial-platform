package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.dto.ReviewRequest;
import com.ezzitouna.backend.entity.Review;
import com.ezzitouna.backend.service.ReviewService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reviews")
@CrossOrigin(origins = "http://localhost:5173")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // ==========================================
    // GET REVIEWS BY PRODUCT
    // ==========================================
    @GetMapping("/product/{id}")
    public List<Review> getReviews(@PathVariable Long id) {
        return reviewService.getReviewsByProduct(id);
    }

    // ==========================================
    // DERNIERS AVIS (public) : GET /reviews/latest?limit=6
    // ==========================================
    @GetMapping("/latest")
    public List<java.util.Map<String, Object>> latest(
            @RequestParam(defaultValue = "6") int limit,
            @RequestParam(defaultValue = "4") int minRating
    ) {
        return reviewService.latest(limit, minRating);
    }
    // ==========================================
    // ADD REVIEW
    // ==========================================
    @PostMapping
    public Review addReview(@RequestBody ReviewRequest request) {
        return reviewService.addReview(request);
    }

    // ==========================================
    // DELETE REVIEW
    // ==========================================
    @DeleteMapping("/{id}")
    public void deleteReview(@PathVariable Long id) {
        reviewService.deleteReview(id);
    }

}