package com.ezzitouna.backend.customer;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Compte client (optionnel : on peut toujours commander sans compte).
 * Séparé des administrateurs (table users) : un client ne peut jamais
 * obtenir les droits d'un admin.
 */
@Entity
@Table(name = "customers")
@Getter
@Setter
@NoArgsConstructor
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 80, nullable = false)
    private String prenom;

    @Column(length = 80, nullable = false)
    private String nom;

    @Column(length = 160, nullable = false, unique = true)
    private String email;

    @Column(length = 30, nullable = false)
    private String telephone;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(nullable = false)
    private String password;

    @Column(name = "adresse_livraison", length = 500)
    private String adresseLivraison;

    @Column(length = 100)
    private String ville;

    private Boolean active = true;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
