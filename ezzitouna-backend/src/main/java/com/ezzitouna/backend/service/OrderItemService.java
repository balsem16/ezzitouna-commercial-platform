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


    // GET ALL ORDER ITEMS
    public List<OrderItem> getAllOrderItems() {
        return repository.findAll();
    }


    // POST ADD ORDER ITEM
    public OrderItem save(OrderItem item) {
        return repository.save(item);
    }


    // PUT UPDATE QUANTITY
    public OrderItem update(Long id, OrderItem item) {

        OrderItem existingItem = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("OrderItem not found with id : " + id));

        existingItem.setQuantity(item.getQuantity());

        return repository.save(existingItem);
    }


    // DELETE ORDER ITEM
    public void delete(Long id) {
        repository.deleteById(id);
    }

}

