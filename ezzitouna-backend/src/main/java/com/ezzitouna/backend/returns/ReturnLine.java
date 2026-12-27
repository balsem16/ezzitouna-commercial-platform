package com.ezzitouna.backend.returns;

import com.ezzitouna.backend.entity.Product;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Produit retourné : quantité, prix payé, remis en stock ou non. */
@Entity
@Table(name = "return_lines")
@Getter
@Setter
@NoArgsConstructor
public class ReturnLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_id")
    private ReturnRequest returnRequest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "product_name", length = 255)
    private String productName;

    @Column(nullable = false)
    private Integer quantity;

    /** Prix unitaire payé par le client */
    @Column(name = "unit_price")
    private Double unitPrice;

    /** Décidé à la réception : true = revendable, remis en stock */
    private Boolean restocked;
}
