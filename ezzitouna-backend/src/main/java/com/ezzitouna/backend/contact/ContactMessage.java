package com.ezzitouna.backend.contact;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/** Message envoyé depuis le formulaire de contact du site. */
@Entity
@Table(name = "contact_messages")
@Getter
@Setter
@NoArgsConstructor
public class ContactMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120, nullable = false)
    private String name;

    @Column(length = 160)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(length = 160)
    private String subject;

    @Column(length = 3000, nullable = false)
    private String message;

    @Column(name = "is_read")
    private Boolean read = false;

    /** Admin qui a traité le message */
    @Column(name = "handled_by", length = 120)
    private String handledBy;

    /** Réponse de l'admin (envoyée par email au client) */
    @Column(length = 3000)
    private String reply;

    @Column(name = "replied_at")
    private LocalDateTime repliedAt;

    @Column(name = "replied_by", length = 120)
    private String repliedBy;

    /** ENVOI, ENVOYE, ECHEC ou NON_CONFIGURE */
    @Column(name = "mail_status", length = 20)
    private String mailStatus;

    @Column(name = "mail_error", length = 300)
    private String mailError;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
