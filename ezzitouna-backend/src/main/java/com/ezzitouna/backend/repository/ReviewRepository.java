package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.Review;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    // Avis approuvés d'un produit, du plus récent au plus ancien
    List<Review> findByProductIdAndApprovedTrueOrderByCreatedAtDesc(Long productId);

    // Derniers avis approuvés (page d'accueil)
    List<Review> findByApprovedTrueOrderByCreatedAtDesc(Pageable pageable);

    List<Review> findAllByOrderByCreatedAtDesc();
}
