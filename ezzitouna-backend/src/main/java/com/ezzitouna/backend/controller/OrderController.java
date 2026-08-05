package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.service.OrderService;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/orders")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {

        this.service = service;

    }


    // =========================================================
    // GET ACTIVE ORDERS
    // =========================================================

    @GetMapping
    public List<Order> getAll() {

        return service.getAllOrders();

    }


    // =========================================================
    // GET ONE ORDER
    // =========================================================

    @GetMapping("/{id}")
    public Order getById(
            @PathVariable Long id
    ) {

        return service.getOrderById(id);

    }


    // =========================================================
    // CREATE ORDER
    // =========================================================

    @PostMapping
    public Order create(
            @RequestBody Order order
    ) {

        return service.save(order);

    }


    // =========================================================
    // TAKE ORDER
    // =========================================================

    @PutMapping("/{id}/take")
    public Order takeOrder(
            @PathVariable Long id
    ) {

        return service.takeOrder(id);

    }


    // =========================================================
    // UPDATE STATUS
    // =========================================================

    @PutMapping("/{id}/status")
    public Order updateStatus(
            @PathVariable Long id,

            @RequestParam String status,

            @RequestParam(required = false)
            String cancellationReason
    ) {

        return service.updateStatus(
                id,
                status,
                cancellationReason
        );

    }


    // =========================================================
    // HISTORY
    // =========================================================

    @GetMapping("/history")
    public List<Order> getHistory(
            @RequestParam(required = false)
            String search
    ) {

        return service.searchHistory(search);

    }


    // =========================================================
    // ADMIN STATISTICS
    // =========================================================

    @GetMapping("/admin/{adminId}/stats")
    public Map<String, Object> getAdminStatistics(
            @PathVariable Long adminId
    ) {

        long orders =
                service.countOrdersByAdmin(adminId);

        double revenue =
                service.calculateRevenueByAdmin(adminId);

        Map<String, Object> stats =
                new HashMap<>();

        stats.put(
                "orders",
                orders
        );

        stats.put(
                "revenue",
                revenue
        );

        return stats;

    }


    // =========================================================
    // DELETE
    // =========================================================

    @DeleteMapping("/{id}")
    public void delete(
            @PathVariable Long id
    ) {

        service.deleteOrder(id);

    }

}