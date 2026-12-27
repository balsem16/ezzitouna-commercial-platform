package com.ezzitouna.backend.repository;


import com.ezzitouna.backend.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;


public interface OrderItemRepository
        extends JpaRepository<OrderItem, Long> {


    boolean existsByProductId(Long productId);



    // Produits les plus vendus (commandes annulées exclues)
    // [productId, name, quantité vendue, chiffre]
    @Query("""
        SELECT
        oi.product.id,
        oi.product.name,
        SUM(oi.quantity),
        SUM(oi.quantity * COALESCE(oi.unitPrice, oi.product.price))
        FROM OrderItem oi
        WHERE UPPER(oi.order.status) <> 'ANNULEE'
        GROUP BY oi.product.id, oi.product.name
        ORDER BY SUM(oi.quantity) DESC
    """)
    List<Object[]> findBestSellingProducts();


}