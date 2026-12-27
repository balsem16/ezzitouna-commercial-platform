package com.ezzitouna.backend.stockalert;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface StockAlertRepository extends JpaRepository<StockAlert, Long> {

    boolean existsByProductIdAndEmailIgnoreCaseAndNotifiedAtIsNull(Long productId, String email);

    long countByEmailIgnoreCaseAndNotifiedAtIsNull(String email);

    /** Demandes en attente dont le produit est de nouveau disponible. */
    @Query("select a from StockAlert a join fetch a.product p "
            + "where a.notifiedAt is null and p.quantity > 0 and (p.available is null or p.available = true)")
    List<StockAlert> findReadyToNotify();

    /** [productId, nombre de demandes en attente] */
    @Query("select a.product.id, count(a) from StockAlert a where a.notifiedAt is null group by a.product.id")
    List<Object[]> countPendingByProduct();

    long countByNotifiedAtIsNotNull();
}
