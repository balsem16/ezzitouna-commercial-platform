package com.ezzitouna.backend.purchase;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query("select distinct po from PurchaseOrder po join fetch po.supplier left join fetch po.lines l left join fetch l.product order by po.createdAt desc")
    List<PurchaseOrder> findAllWithLines();

    long countBySupplierId(Long supplierId);

    long countByReferenceStartingWith(String prefix);

    /** [productId, quantité attendue] des bons envoyés mais pas encore reçus */
    @Query("select l.product.id, sum(l.quantity) from PurchaseOrderLine l where l.purchaseOrder.status = 'ENVOYE' group by l.product.id")
    List<Object[]> incomingByProduct();
}
