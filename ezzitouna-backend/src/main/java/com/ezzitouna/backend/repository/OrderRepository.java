package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.Order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrderRepository
        extends JpaRepository<Order, Long> {

    // =========================================================
    // ACTIVE ORDERS
    // =========================================================
    // EN_ATTENTE
    // EN_PREPARATION
    // EXPEDIEE
    //
    // LIVREE et ANNULEE ne sont pas affichées dans Orders.
    // =========================================================

    @Query("""
        SELECT o
        FROM Order o
        WHERE UPPER(o.status) NOT IN ('LIVREE', 'ANNULEE')
        ORDER BY o.dateCommande DESC
    """)
    List<Order> findActiveOrders();


    // =========================================================
    // GET ORDERS BY ADMIN
    // =========================================================

    List<Order> findByAdminId(Long adminId);


    // =========================================================
    // COUNT ORDERS BY ADMIN
    // =========================================================

    long countByAdminId(Long adminId);


    // =========================================================
    // COUNT DELIVERED ORDERS BY ADMIN
    // =========================================================

    long countByAdminIdAndStatus(
            Long adminId,
            String status
    );


    // =========================================================
    // REVENUE BY ADMIN
    // =========================================================
    // UNIQUEMENT LIVREE
    // =========================================================

    @Query("""
        SELECT COALESCE(SUM(o.total), 0.0)
        FROM Order o
        WHERE o.admin.id = :adminId
        AND UPPER(o.status) = 'LIVREE'
    """)
    Double calculateRevenueByAdmin(
            @Param("adminId") Long adminId
    );


    // =========================================================
    // HISTORY
    // =========================================================
    // LIVREE + ANNULEE
    // =========================================================

    @Query("""
        SELECT o
        FROM Order o
        WHERE UPPER(o.status) IN ('LIVREE', 'ANNULEE')
        ORDER BY o.completedDate DESC, o.dateCommande DESC
    """)
    List<Order> findHistory();


    // =========================================================
    // SEARCH HISTORY BY CLIENT
    // =========================================================

    @Query("""
        SELECT o
        FROM Order o
        WHERE UPPER(o.status) IN ('LIVREE', 'ANNULEE')
        AND (
            LOWER(o.nom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(o.prenom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(o.reference) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR o.telephone LIKE CONCAT('%', :keyword, '%')
        )
        ORDER BY o.completedDate DESC, o.dateCommande DESC
    """)
    List<Order> searchHistory(
            @Param("keyword") String keyword
    );


    // =========================================================
    // GLOBAL REVENUE
    // =========================================================
    // UNIQUEMENT LIVREE
    // =========================================================

    @Query("""
        SELECT COALESCE(SUM(o.total), 0.0)
        FROM Order o
        WHERE UPPER(o.status) = 'LIVREE'
    """)
    Double calculateGlobalRevenue();



    // =========================================================
    // REFERENCE
    // =========================================================

    boolean existsByReference(String reference);

    Optional<Order> findByReferenceIgnoreCase(String reference);

    // ---------------- livreurs ----------------

    long countByCourierIdAndStatusIn(Long courierId, java.util.Collection<String> statuses);

    List<Order> findByCourierIdOrderByDateCommandeDesc(Long courierId);

    // ---------------- comptes clients ----------------

    List<Order> findByCustomerIdOrderByDateCommandeDesc(Long customerId);

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE Order o SET o.courier = null WHERE o.courier.id = :courierId")
    void clearCourier(@Param("courierId") Long courierId);

    List<Order> findByReferenceIsNull();


    // =========================================================
    // ANTI-SPAM / RESUME
    // =========================================================

    long countByTelephoneAndStatus(String telephone, String status);

    long countByAdminIsNullAndStatusIn(List<String> statuses);

    long countByStatus(String status);

    @Query("SELECT COALESCE(MAX(o.id), 0) FROM Order o")
    Long findMaxId();

    List<Order> findTop6ByOrderByDateCommandeDesc();

}
