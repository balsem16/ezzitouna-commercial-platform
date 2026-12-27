package com.ezzitouna.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name="users")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})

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


    // Jamais renvoyé dans les réponses JSON
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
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