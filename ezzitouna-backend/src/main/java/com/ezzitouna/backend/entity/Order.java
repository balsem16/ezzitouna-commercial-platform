package com.ezzitouna.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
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
    // REFERENCE PUBLIQUE (ex : EZ-261209-7KQ2M)
    // =========================================================
    // Donnée au client pour suivre sa commande.
    // =========================================================

    @Column(name = "reference", unique = true, length = 30)
    private String reference;


    // =========================================================
    // CLIENT
    // =========================================================

    private String nom;

    private String prenom;

    private String telephone;

    private String email;

    @Column(name = "adresse_livraison", length = 500)
    private String adresseLivraison;

    @Column(name = "ville", length = 100)
    private String ville;

    @Column(name = "notes", length = 1000)
    private String notes;


    // =========================================================
    // PAIEMENT
    // =========================================================

    @Column(name = "payment_method", length = 50)
    private String paymentMethod = "PAIEMENT_A_LA_LIVRAISON";


    // =========================================================
    // STATUS
    // =========================================================
    // EN_ATTENTE -> EN_PREPARATION -> EXPEDIEE -> LIVREE
    //        \___________\_______________\______-> ANNULEE
    // =========================================================

    @Column(name = "status")
    private String status = "EN_ATTENTE";


    // =========================================================
    // DATES
    // =========================================================

    @CreationTimestamp
    @Column(name = "date_commande")
    private LocalDateTime dateCommande;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "taken_at")
    private LocalDateTime takenAt;

    // Remplie lorsque la commande devient LIVREE ou ANNULEE
    @Column(name = "completed_date")
    private LocalDateTime completedDate;


    // =========================================================
    // RAISON ANNULATION (status = ANNULEE)
    // =========================================================

    @Column(name = "cancellation_reason", length = 1000)
    private String cancellationReason;


    // Qui a annulé : "CLIENT" ou le nom de l'admin
    @Column(name = "cancelled_by", length = 100)
    private String cancelledBy;


    // =========================================================
    // NOTE INTERNE ADMIN (jamais montrée au client)
    // =========================================================

    @Column(name = "admin_note", length = 2000)
    private String adminNote;


    // =========================================================
    // MONTANTS
    // =========================================================
    // subtotal = somme des lignes
    // total    = subtotal + shippingFee
    // =========================================================

    @Column(name = "subtotal")
    private Double subtotal = 0.0;

    @Column(name = "shipping_fee")
    private Double shippingFee = 0.0;

    @Column(name = "total")
    private Double total = 0.0;

    /** Remise du code promo (DT). total = subtotal - discount + shippingFee */
    @Column(name = "discount")
    private Double discount = 0.0;

    @Column(name = "coupon_code", length = 40)
    private String couponCode;

    /** Livreur affecté (le lien secret du livreur n'est jamais renvoyé ici) */
    @ManyToOne
    @JoinColumn(name = "courier_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"token", "hibernateLazyInitializer", "handler"})
    private com.ezzitouna.backend.courier.Courier courier;

    /** Compte client qui a passé la commande (null = commande sans compte) */
    @ManyToOne
    @JoinColumn(name = "customer_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private com.ezzitouna.backend.customer.Customer customer;


    // =========================================================
    // STOCK
    // =========================================================
    // true quand le stock a été déduit (passage en préparation).
    // Permet de remettre le stock si la commande est annulée.
    // =========================================================

    @Column(name = "stock_deducted")
    private Boolean stockDeducted = false;


    // =========================================================
    // ADMIN RESPONSABLE
    // =========================================================

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "admin_id")
    @JsonIgnoreProperties({"password", "hibernateLazyInitializer", "handler"})
    private User admin;


    // =========================================================
    // ORDER ITEMS
    // =========================================================

    @OneToMany(
            mappedBy = "order",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<OrderItem> items = new ArrayList<>();

}
