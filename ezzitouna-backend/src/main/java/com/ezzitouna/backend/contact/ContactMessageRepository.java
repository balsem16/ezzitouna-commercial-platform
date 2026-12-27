package com.ezzitouna.backend.contact;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {

    List<ContactMessage> findAllByOrderByCreatedAtDesc();

    long countByReadFalse();

    long countByPhoneAndCreatedAtAfter(String phone, LocalDateTime after);

    long countByEmailIgnoreCaseAndCreatedAtAfter(String email, LocalDateTime after);
}
