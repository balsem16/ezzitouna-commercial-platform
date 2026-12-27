package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ProductRepository
        extends JpaRepository<Product, Long> {

    // =========================
    // SEARCH BY NAME
    // =========================

    List<Product> findByNameContainingIgnoreCase(
            String name
    );

    // =========================
    // AVAILABLE PRODUCTS
    // =========================

    List<Product> findByAvailableTrue();

    // =========================
    // LOW STOCK PRODUCTS
    // =========================

    @Query("""
            SELECT p.id, p.name, p.quantity
            FROM Product p
            WHERE COALESCE(p.quantity, 0) <= 5
            ORDER BY p.quantity ASC
            """)
    List<Object[]> findLowStockProducts();
}