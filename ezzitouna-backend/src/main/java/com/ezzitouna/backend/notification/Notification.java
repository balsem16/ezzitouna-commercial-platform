package com.ezzitouna.backend.notification;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Notification affichée aux admins (cloche de l'espace admin).
 * L'état "lu" est gardé dans le navigateur de chaque admin
 * (dernier id vu), ce qui évite une table de liaison.
 */
@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** NEW_ORDER, CLIENT_CANCEL, LOW_STOCK, OUT_OF_STOCK, NEW_REVIEW, NEW_MESSAGE */
    @Column(length = 40, nullable = false)
    private String type;

    @Column(length = 200, nullable = false)
    private String title;

    @Column(length = 1000)
    private String message;

    /** Page de l'admin à ouvrir au clic (ex : /orders) */
    @Column(length = 200)
    private String link;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
