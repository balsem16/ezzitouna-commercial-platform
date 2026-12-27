package com.ezzitouna.backend.service;

import com.ezzitouna.backend.dto.ReviewRequest;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.Review;
import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.ReviewRepository;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final NotificationService notifications;

    public ReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository,
            NotificationService notifications
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.notifications = notifications;
    }


    // ==========================================
    // GET REVIEWS BY PRODUCT
    // ==========================================

    public List<Review> getReviewsByProduct(Long productId) {

        return reviewRepository
                .findByProductIdAndApprovedTrueOrderByCreatedAtDesc(productId);
    }


    // ==========================================
    // DERNIERS AVIS (page d'accueil)
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> latest(int limit, int minRating) {

        List<Map<String, Object>> result = new ArrayList<>();

        for (Review r : reviewRepository.findByApprovedTrueOrderByCreatedAtDesc(
                PageRequest.of(0, Math.max(1, Math.min(limit * 3, 60))))) {

            if (result.size() >= limit) break;

            if (r.getRating() == null || r.getRating() < minRating) continue;
            if (r.getComment() == null || r.getComment().isBlank()) continue;

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("clientName", r.getClientName());
            m.put("comment", r.getComment());
            m.put("rating", r.getRating());
            m.put("createdAt", r.getCreatedAt());
            m.put("productId", r.getProduct() == null ? null : r.getProduct().getId());
            m.put("productName", r.getProduct() == null ? null : r.getProduct().getName());
            result.add(m);
        }

        return result;
    }


    // ==========================================
    // ADD REVIEW
    // ==========================================

    public Review addReview(ReviewRequest request) {

        Product product = productRepository
                .findById(request.getProductId())
                .orElseThrow(() ->
                        new RuntimeException("Produit introuvable."));

        if (request.getRating() < 1 || request.getRating() > 5) {
            throw new RuntimeException("La note doit être comprise entre 1 et 5.");
        }

        if (request.getClientName() == null || request.getClientName().isBlank()) {
            throw new RuntimeException("Indiquez votre nom.");
        }

        if (request.getComment() == null || request.getComment().trim().length() < 3) {
            throw new RuntimeException("Votre avis est trop court.");
        }

        Review review = new Review();
        review.setClientName(request.getClientName().trim());
        review.setComment(request.getComment().trim());
        review.setRating(request.getRating());
        review.setProduct(product);
        review.setApproved(true);
        review.setCreatedAt(LocalDateTime.now());

        Review saved = reviewRepository.save(review);

        notifications.notify(
                "NEW_REVIEW",
                "Nouvel avis " + "★".repeat(request.getRating()) + " sur " + product.getName(),
                saved.getClientName() + " : " + saved.getComment(),
                "/avis"
        );

        return saved;
    }


    // ==========================================
    // DELETE REVIEW
    // ==========================================

    /** Tous les avis (visibles et masqués) pour l'administration. */
    public List<Map<String, Object>> allForAdmin() {
        List<Map<String, Object>> list = new java.util.ArrayList<>();
        for (Review r : reviewRepository.findAllByOrderByCreatedAtDesc()) {
            Map<String, Object> m = new java.util.LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("clientName", r.getClientName());
            m.put("comment", r.getComment());
            m.put("rating", r.getRating());
            m.put("createdAt", r.getCreatedAt());
            m.put("approved", r.isApproved());
            m.put("productId", r.getProduct() != null ? r.getProduct().getId() : null);
            m.put("productName", r.getProduct() != null ? r.getProduct().getName() : null);
            m.put("sentiment", com.ezzitouna.backend.ai.SentimentService.label(
                    com.ezzitouna.backend.ai.SentimentService.reviewScore(r)));
            list.add(m);
        }
        return list;
    }

    /** Afficher / masquer un avis sur le site. */
    @org.springframework.transaction.annotation.Transactional
    public Map<String, Object> setApproved(Long id, boolean approved) {
        Review r = reviewRepository.findById(id).orElseThrow(() -> new RuntimeException("Avis introuvable."));
        r.setApproved(approved);
        reviewRepository.save(r);
        return Map.of("id", r.getId(), "approved", r.isApproved());
    }

    public void deleteReview(Long id) {

        if (!reviewRepository.existsById(id)) {
            throw new RuntimeException("Avis introuvable.");
        }

        reviewRepository.deleteById(id);
    }
}
