package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    // ==========================================
    // GET APPROVED REVIEWS BY PRODUCT
    // ORDERED BY NEWEST FIRST
    // ==========================================
    List<Review> findByProductIdAndApprovedTrueOrderByCreatedAtDesc(Long productId);

}