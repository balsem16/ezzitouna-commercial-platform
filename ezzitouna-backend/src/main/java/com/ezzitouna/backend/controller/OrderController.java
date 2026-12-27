package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.dto.OrderQuoteResponse;
import com.ezzitouna.backend.dto.OrderRequest;
import com.ezzitouna.backend.dto.OrderStatusRequest;
import com.ezzitouna.backend.dto.OrderTrackingResponse;
import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.service.OrderService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderService service;
    private final com.ezzitouna.backend.customer.CustomerService customerLookup;

    public OrderController(OrderService service, com.ezzitouna.backend.customer.CustomerService customerLookup) {

        this.service = service;
        this.customerLookup = customerLookup;

    }


    // =========================================================
    // PUBLIC : DEVIS (prix réels + stock) - POST /orders/quote
    // =========================================================

    @PostMapping("/quote")
    public OrderQuoteResponse quote(
            @RequestBody OrderRequest request
    ) {

        return service.quote(request == null ? null : request.getItems(), request == null ? null : request.getCouponCode());

    }


    // =========================================================
    // PUBLIC : CREER UNE COMMANDE - POST /orders
    // =========================================================

    @PostMapping
    public ResponseEntity<Order> create(
            @RequestBody OrderRequest request
    ) {

        // Client connecté (jeton CLIENT) : la commande est rattachée à son compte
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.create(request, customerLookup.current()));

    }


    // =========================================================
    // PUBLIC : SUIVI - GET /orders/track?reference=..&telephone=..
    // =========================================================

    @GetMapping("/track")
    public OrderTrackingResponse track(
            @RequestParam String reference,
            @RequestParam String telephone
    ) {

        return service.track(reference, telephone);

    }


    // =========================================================
    // PUBLIC : ANNULATION PAR LE CLIENT (EN_ATTENTE uniquement)
    // body : { reference, telephone, reason }
    // =========================================================

    @PostMapping("/track/cancel")
    public OrderTrackingResponse cancelByClient(
            @RequestBody Map<String, String> body
    ) {

        return service.cancelByClient(
                body.get("reference"),
                body.get("telephone"),
                body.get("reason")
        );

    }


    // =========================================================
    // ADMIN : RESUME (badge + nouvelles commandes)
    // =========================================================

    @GetMapping("/summary")
    public Map<String, Object> summary() {

        return service.summary();

    }


    // =========================================================
    // ADMIN : COMMANDES ACTIVES
    // =========================================================

    @GetMapping
    public List<Order> getAll() {

        return service.getAllOrders();

    }


    // =========================================================
    // ADMIN : HISTORIQUE (LIVREE + ANNULEE)
    // =========================================================

    @GetMapping("/history")
    public List<Order> getHistory(
            @RequestParam(required = false)
            String search
    ) {

        return service.searchHistory(search);

    }


    // =========================================================
    // ADMIN : UNE COMMANDE
    // =========================================================

    @GetMapping("/{id}")
    public Order getById(
            @PathVariable Long id
    ) {

        return service.getOrderById(id);

    }


    // =========================================================
    // ADMIN : PRENDRE / LIBERER UNE COMMANDE
    // =========================================================

    @PutMapping("/{id}/take")
    public Order takeOrder(
            @PathVariable Long id
    ) {

        return service.takeOrder(id);

    }

    @PutMapping("/{id}/release")
    public Order releaseOrder(
            @PathVariable Long id
    ) {

        return service.releaseOrder(id);

    }


    // =========================================================
    // ADMIN : CHANGER LE STATUT
    // =========================================================
    // Accepte soit un body JSON { status, cancellationReason },
    // soit les anciens paramètres ?status=..&cancellationReason=..
    // =========================================================

    @PutMapping("/{id}/status")
    public Order updateStatus(
            @PathVariable Long id,

            @RequestParam(required = false)
            String status,

            @RequestParam(required = false)
            String cancellationReason,

            @RequestBody(required = false)
            OrderStatusRequest body
    ) {

        String finalStatus = body != null && body.getStatus() != null
                ? body.getStatus()
                : status;

        String finalReason = body != null && body.getCancellationReason() != null
                ? body.getCancellationReason()
                : cancellationReason;

        return service.updateStatus(id, finalStatus, finalReason);

    }


    // =========================================================
    // ADMIN : NOTE INTERNE - body : { adminNote }
    // =========================================================

    @PutMapping("/{id}/note")
    public Order updateNote(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {

        return service.updateAdminNote(id, body.get("adminNote"));

    }


    // =========================================================
    // ADMIN STATISTICS
    // =========================================================

    @GetMapping("/admin/{adminId}/stats")
    public Map<String, Object> getAdminStatistics(
            @PathVariable Long adminId
    ) {

        Map<String, Object> stats = new HashMap<>();

        stats.put("orders", service.countOrdersByAdmin(adminId));
        stats.put("delivered", service.countDeliveredOrdersByAdmin(adminId));
        stats.put("revenue", service.calculateRevenueByAdmin(adminId));

        return stats;

    }


    // =========================================================
    // SUPER ADMIN : SUPPRIMER
    // =========================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id
    ) {

        service.deleteOrder(id);

        return ResponseEntity.noContent().build();

    }

}
