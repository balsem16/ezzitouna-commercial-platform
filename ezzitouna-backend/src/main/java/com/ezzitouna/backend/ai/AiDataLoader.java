package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.repository.OrderRepository;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Accès commun aux données utilisées par les modules IA.
 * Les services appelants sont @Transactional(readOnly = true)
 * pour pouvoir lire les lignes de commande (lazy).
 */
@Component
public class AiDataLoader {

    private final OrderRepository orderRepository;

    public AiDataLoader(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    /** Toutes les commandes (avec date). */
    public List<Order> allOrders() {

        List<Order> result = new ArrayList<>();

        for (Order o : orderRepository.findAll()) {
            if (o.getDateCommande() != null) {
                result.add(o);
            }
        }

        result.sort((a, b) -> a.getDateCommande().compareTo(b.getDateCommande()));

        return result;
    }

    /** Commandes non annulées (= ventes réelles ou en cours). */
    public List<Order> validOrders() {

        List<Order> result = new ArrayList<>();

        for (Order o : allOrders()) {
            if (!"ANNULEE".equals(status(o))) {
                result.add(o);
            }
        }

        return result;
    }

    public static String status(Order o) {

        return o.getStatus() == null ? "EN_ATTENTE" : o.getStatus().trim().toUpperCase();
    }

    /** Clé client = 8 derniers chiffres du téléphone. */
    public static String customerKey(Order o) {

        if (o.getTelephone() == null) {
            return "inconnu";
        }

        String digits = o.getTelephone().replaceAll("\\D", "");

        return digits.length() > 8 ? digits.substring(digits.length() - 8) : digits;
    }

    public static double total(Order o) {

        return o.getTotal() == null ? 0.0 : o.getTotal();
    }

    public static int quantity(OrderItem item) {

        return item.getQuantity() == null ? 0 : item.getQuantity();
    }

    public static double round(double v, int decimals) {

        double f = Math.pow(10, decimals);

        return Math.round(v * f) / f;
    }
}
