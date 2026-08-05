package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.Category;
import com.ezzitouna.backend.service.CategoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/categories")
@CrossOrigin(origins = "http://localhost:5173")
public class CategoryController {

    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    // GET ALL
    @GetMapping
    public List<Category> getAllCategories() {
        return service.getAllCategories();
    }

    // GET BY ID
    @GetMapping("/{id}")
    public Category getCategory(@PathVariable Long id) {
        return service.getCategoryById(id);
    }

    // POST
    @PostMapping
    public Category addCategory(@RequestBody Category category) {
        return service.save(category);
    }

    // PUT
    @PutMapping("/{id}")
    public Category updateCategory(
            @PathVariable Long id,
            @RequestBody Category category) {

        return service.updateCategory(id, category);
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable Long id) {

        try {

            service.deleteCategory(id);

            return ResponseEntity.ok("Category deleted successfully");

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest().body(e.getMessage());

        }
    }
}