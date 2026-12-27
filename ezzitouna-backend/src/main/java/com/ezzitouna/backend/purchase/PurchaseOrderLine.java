package com.ezzitouna.backend.purchase;

import com.ezzitouna.backend.entity.Product;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Une ligne d'un bon d'achat : produit, quantité commandée, coût unitaire. */
@Entity
@Table(name = "purchase_order_lines")
@Getter
@Setter
@NoArgsConstructor
public class PurchaseOrderLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "purchase_order_id")
    private PurchaseOrder purchaseOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(nullable = false)
    private Integer quantity;

    /** Prix d'achat unitaire HT (facultatif) */
    @Column(name = "unit_cost")
    private Double unitCost;

    /** Quantité réellement reçue (renseignée à la réception) */
    @Column(name = "received_quantity")
    private Integer receivedQuantity;
}
