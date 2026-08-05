package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.AuditLog;
import com.ezzitouna.backend.repository.AuditLogRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository repository;

    public AuditLogService(
            AuditLogRepository repository
    ) {

        this.repository = repository;

    }


    // =========================
    // SAVE AUDIT
    // EXISTING METHOD
    // =========================

    public void save(
            String action,
            String username,
            String email
    ) {

        AuditLog log = new AuditLog();

        log.setAction(action);

        log.setUsername(username);

        log.setEmail(email);

        repository.save(log);

    }


    // =========================
    // GET ALL AUDIT LOGS
    // =========================

    public List<AuditLog> getAll() {

        return repository.findAll();

    }

}
