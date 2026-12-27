package com.ezzitouna.backend.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Vue publique (limitée) d'une commande pour le suivi client.
 * Ne contient pas d'informations sur l'admin ni l'email.
 */
@Getter
@Setter
@NoArgsConstructor
public class OrderTrackingResponse {

    private double discount;

    private String reference;

    private String status;

    private String prenom;

    private String adresseLivraison;

    private String ville;

    private LocalDateTime dateCommande;

    private LocalDateTime updatedAt;

    private LocalDateTime completedDate;

    private String cancellationReason;

    private double subtotal;

    private double shippingFee;

    private double total;

    private List<OrderQuoteResponse.Line> items = new ArrayList<>();
}
