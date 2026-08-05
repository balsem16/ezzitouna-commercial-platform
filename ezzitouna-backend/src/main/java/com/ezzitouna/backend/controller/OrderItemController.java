package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.service.OrderItemService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/order-items")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderItemController {

    private final OrderItemService service;

    public OrderItemController(OrderItemService service) {
        this.service = service;
    }


    @GetMapping
    public List<OrderItem> getAll() {
        return service.getAllOrderItems();
    }


    @PostMapping
    public OrderItem add(@RequestBody OrderItem item) {
        return service.save(item);
    }


    @PutMapping("/{id}")
    public OrderItem update(@PathVariable Long id,
                            @RequestBody OrderItem item) {
        return service.update(id, item);
    }


    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
