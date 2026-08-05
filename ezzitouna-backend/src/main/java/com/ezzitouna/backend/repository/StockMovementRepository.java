package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long> {


    // =========================================================
    // ALL STOCK HISTORY
    // =========================================================

    List<StockMovement> findAllByOrderByMovementDateDesc();


    // =========================================================
    // HISTORY BY PRODUCT
    // =========================================================

    List<StockMovement> findByProductIdOrderByMovementDateDesc(
            Long productId
    );


    // =========================================================
    // HISTORY BY TYPE
    // =========================================================

    List<StockMovement> findByTypeOrderByMovementDateDesc(
            String type
    );

}