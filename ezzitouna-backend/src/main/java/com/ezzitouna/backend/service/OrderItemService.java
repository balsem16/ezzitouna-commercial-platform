package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.repository.OrderItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class OrderItemService {

    private final OrderItemRepository repository;

    public OrderItemService(OrderItemRepository repository) {
        this.repository = repository;
    }

    // GET ALL ORDER ITEMS (lecture seule)
    public List<OrderItem> getAllOrderItems() {
        return repository.findAll();
    }

}
