package com.ezzitouna.backend.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Données envoyées par le client lors d'une commande
 * (ou d'une demande de devis /orders/quote).
 * Les prix et totaux ne sont JAMAIS acceptés du client :
 * ils sont recalculés côté serveur.
 */
@Getter
@Setter
@NoArgsConstructor
public class OrderRequest {

    /** Code promo (optionnel) */
    private String couponCode;

    private String nom;

    private String prenom;

    private String telephone;

    private String email;

    private String adresseLivraison;

    private String ville;

    private String notes;

    private List<Item> items;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class Item {

        private Long productId;

        private Integer quantity;
    }
}
