package com.ezzitouna.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders")

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================================
    // CLIENT
    // =========================================================

    private String nom;

    private String prenom;

    private String telephone;

    private String email;


    @Column(name = "adresse_livraison")
    private String adresseLivraison;


    // =========================================================
    // STATUS
    // =========================================================

    @Column(name = "status")
    private String status = "EN_ATTENTE";


    // =========================================================
    // DATE COMMANDE
    // =========================================================

    @CreationTimestamp
    @Column(name = "date_commande")
    private LocalDateTime dateCommande;


    // =========================================================
    // DATE DE FIN
    // =========================================================
    // Remplie lorsque la commande devient :
    //
    // LIVREE
    // ou
    // ANNULEE
    //
    // Elle permet de savoir quand la commande
    // a été terminée.
    // =========================================================

    @Column(name = "completed_date")
    private LocalDateTime completedDate;


    // =========================================================
    // RAISON ANNULATION
    // =========================================================
    // Utilisée uniquement lorsque :
    //
    // status = ANNULEE
    // =========================================================

    @Column(
            name = "cancellation_reason",
            length = 1000
    )
    private String cancellationReason;


    // =========================================================
    // TOTAL
    // =========================================================

    @Column(name = "total")
    private Double total = 0.0;


    // =========================================================
    // ADMIN RESPONSABLE
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id")
    private User admin;


    // =========================================================
    // ORDER ITEMS
    // =========================================================

    @OneToMany(
            mappedBy = "order",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<OrderItem> items;

}