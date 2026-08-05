package com.ezzitouna.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name="users")

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @Column(nullable = false)
    private String username;


    @Column(unique = true, nullable = false)
    private String email;


    @Column(nullable = false)
    private String password;


    @Column(nullable = false)
    private String role;


    // وقت إنشاء الحساب
    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();


    // =========================
    // ACTIVE / INACTIVE
    // =========================

    @Column(nullable = false)
    private Boolean active = true;

}