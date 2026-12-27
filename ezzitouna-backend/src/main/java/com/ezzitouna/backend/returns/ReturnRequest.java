package com.ezzitouna.backend.returns;

import com.ezzitouna.backend.entity.Order;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Demande de retour sur une commande livrée.
 * DEMANDE -> ACCEPTE -> RECU -> CLOTURE (remboursement, échange ou avoir) ; REFUSE possible avant réception.
 */
@Entity
@Table(name = "return_requests")
@Getter
@Setter
@NoArgsConstructor
public class ReturnRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private Order order;

    @Column(nullable = false, length = 20)
    private String status = "DEMANDE";

    /** DEFECTUEUX, ABIME, ERREUR, NE_CONVIENT_PAS, AUTRE */
    @Column(nullable = false, length = 30)
    private String reason;

    @Column(name = "customer_comment", length = 1000)
    private String customerComment;

    /** Message de l'équipe, visible par le client */
    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    /** REMBOURSEMENT, ECHANGE, AVOIR */
    @Column(length = 20)
    private String resolution;

    @Column(name = "refund_amount")
    private Double refundAmount;

    /** CLIENT (formulaire de suivi) ou ADMIN (saisi par l'équipe) */
    @Column(length = 10)
    private String source = "CLIENT";

    @Column(name = "handled_by", length = 120)
    private String handledBy;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "received_at")
    private LocalDateTime receivedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @OneToMany(mappedBy = "returnRequest", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<ReturnLine> lines = new ArrayList<>();
}
