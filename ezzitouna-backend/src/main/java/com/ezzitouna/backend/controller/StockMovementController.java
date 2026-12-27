package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.service.StockMovementService;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Mouvements de stock (admin).
 * Les réponses sont des objets simples (pas d'entités Hibernate) :
 * plus d'erreur de sérialisation sur les relations "lazy".
 */
@RestController
@RequestMapping("/stock")
public class StockMovementController {

    private final StockMovementService service;

    public StockMovementController(StockMovementService service) {
        this.service = service;
    }

    // GET /stock/history
    @GetMapping("/history")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllMovements() {
        return service.getAllMovements().stream().map(StockMovementService::view).toList();
    }

    // GET /stock/history/product/{productId}
    @GetMapping("/history/product/{productId}")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getByProduct(@PathVariable Long productId) {
        return service.getMovementsByProduct(productId).stream().map(StockMovementService::view).toList();
    }

    // POST /stock/movement?productId=&type=&quantity=&reason=
    // type : ADDED, RETURNED (+), SOLD, DAMAGED (-), ADJUSTED (= stock compté)
    @PostMapping("/movement")
    @Transactional
    public Map<String, Object> addMovement(
            @RequestParam Long productId,
            @RequestParam String type,
            @RequestParam Integer quantity,
            @RequestParam(required = false) String reason
    ) {
        return StockMovementService.view(service.addMovement(productId, type, quantity, reason));
    }

    // DELETE /stock/movement/{id}
    @DeleteMapping("/movement/{id}")
    public void deleteMovement(@PathVariable Long id) {
        service.deleteMovement(id);
    }
}
