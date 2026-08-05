package com.ezzitouna.backend.service;

import com.ezzitouna.backend.dto.ReviewRequest;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.Review;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.ReviewRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
    }

    // ==========================================
    // GET REVIEWS BY PRODUCT
    // ==========================================
    public List<Review> getReviewsByProduct(Long productId) {

        return reviewRepository
                .findByProductIdAndApprovedTrueOrderByCreatedAtDesc(productId);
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

        Review review = new Review();

        review.setClientName(request.getClientName());
        review.setComment(request.getComment());
        review.setRating(request.getRating());
        review.setProduct(product);
        review.setApproved(true);
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // ==========================================
    // DELETE REVIEW
    // ==========================================
    public void deleteReview(Long id) {

        if (!reviewRepository.existsById(id)) {
            throw new RuntimeException("Avis introuvable.");
        }

        reviewRepository.deleteById(id);
    }

}