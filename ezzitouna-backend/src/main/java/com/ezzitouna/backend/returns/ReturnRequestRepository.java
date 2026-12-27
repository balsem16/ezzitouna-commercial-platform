package com.ezzitouna.backend.returns;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReturnRequestRepository extends JpaRepository<ReturnRequest, Long> {

    @Query("select distinct r from ReturnRequest r join fetch r.order o left join fetch r.lines l left join fetch l.product order by r.createdAt desc")
    List<ReturnRequest> findAllWithLines();

    @Query("select distinct r from ReturnRequest r left join fetch r.lines l left join fetch l.product where r.order.id = :orderId order by r.createdAt desc")
    List<ReturnRequest> findByOrderIdWithLines(@Param("orderId") Long orderId);

    long countByReferenceStartingWith(String prefix);

    long countByStatus(String status);
}
