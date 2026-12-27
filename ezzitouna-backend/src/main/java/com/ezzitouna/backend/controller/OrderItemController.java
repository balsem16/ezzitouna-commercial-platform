package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.service.OrderItemService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Lecture seule : les lignes de commande sont créées
 * uniquement via POST /orders (prix et totaux calculés
 * par le serveur). Les anciens endpoints POST/PUT/DELETE
 * permettaient de modifier une commande sans recalculer
 * son total : ils ont été retirés.
 */
@RestController
@RequestMapping("/order-items")
public class OrderItemController {

    private final OrderItemService service;

    public OrderItemController(OrderItemService service) {
        this.service = service;
    }


    @GetMapping
    public List<OrderItem> getAll() {
        return service.getAllOrderItems();
    }
}
