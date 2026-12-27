package com.ezzitouna.backend.notification;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByOrderByIdDesc(Pageable pageable);

    long countByIdGreaterThan(Long id);

    @Query("SELECT COALESCE(MAX(n.id), 0) FROM Notification n")
    Long findMaxId();
}
