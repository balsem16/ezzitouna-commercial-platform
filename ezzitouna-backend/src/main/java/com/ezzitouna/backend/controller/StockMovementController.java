package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.StockMovement;
import com.ezzitouna.backend.service.StockMovementService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stock")
@CrossOrigin(origins = "http://localhost:5173")
public class StockMovementController {

    private final StockMovementService service;


    public StockMovementController(
            StockMovementService service
    ) {

        this.service = service;

    }


    // =========================================================
    // GET ALL STOCK HISTORY
    // =========================================================

    @GetMapping("/history")
    public List<StockMovement> getAllMovements() {

        return service.getAllMovements();

    }


    // =========================================================
    // GET HISTORY BY PRODUCT
    // =========================================================

    @GetMapping("/history/product/{productId}")
    public List<StockMovement> getByProduct(
            @PathVariable Long productId
    ) {

        return service.getMovementsByProduct(productId);

    }


    // =========================================================
    // ADD STOCK MOVEMENT
    // =========================================================

    @PostMapping("/movement")
    public StockMovement addMovement(

            @RequestParam Long productId,

            @RequestParam String type,

            @RequestParam Integer quantity,

            @RequestParam(required = false)
            String reason

    ) {

        return service.addMovement(
                productId,
                type,
                quantity,
                reason
        );

    }


    // =========================================================
    // DELETE MOVEMENT
    // =========================================================

    @DeleteMapping("/movement/{id}")
    public void deleteMovement(
            @PathVariable Long id
    ) {

        service.deleteMovement(id);

    }

}