package com.ezzitouna.backend.repository;


import com.ezzitouna.backend.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;


public interface OrderItemRepository
        extends JpaRepository<OrderItem, Long> {


    boolean existsByProductId(Long productId);



    @Query("""
        SELECT 
        oi.product.name,
        SUM(oi.quantity)
        FROM OrderItem oi
        GROUP BY oi.product.name
        ORDER BY SUM(oi.quantity) DESC
    """)
    List<Object[]> findBestSellingProducts();


}