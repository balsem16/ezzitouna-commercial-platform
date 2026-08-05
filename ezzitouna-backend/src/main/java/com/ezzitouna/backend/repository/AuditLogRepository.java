package com.ezzitouna.backend.repository;

import com.ezzitouna.backend.entity.AuditLog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository
        extends JpaRepository<AuditLog, Long> {


    // =========================
    // ACTIVITIES OF AN ADMIN
    // =========================

    List<AuditLog> findByEmailOrderByDateDesc(
            String email
    );


    // =========================
    // TOTAL ACTIVITIES
    // =========================

    long countByEmail(
            String email
    );


    // =========================
    // COUNT SPECIFIC ACTION
    // =========================

    long countByEmailAndAction(
            String email,
            String action
    );

}