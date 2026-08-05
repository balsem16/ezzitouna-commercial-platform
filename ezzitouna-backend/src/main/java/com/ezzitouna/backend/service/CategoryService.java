package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Category;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.CategoryRepository;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository repository;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    public CategoryService(
            CategoryRepository repository,
            AuditLogService auditLogService,
            UserRepository userRepository
    ) {
        this.repository = repository;
        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
    }

    // GET ALL
    public List<Category> getAllCategories() {
        return repository.findAll();
    }

    // GET BY ID
    public Category getCategoryById(Long id) {
        return repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Category not found with id : " + id));
    }

    // POST
    public Category save(Category category) {

        Category saved = repository.save(category);

        logAction(
                "CREATE_CATEGORY"
        );

        return saved;
    }

    // PUT
    public Category updateCategory(Long id, Category category) {

        Category existing = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Category not found with id : " + id)
                );

        existing.setName(category.getName());
        existing.setDescription(category.getDescription());

        Category saved = repository.save(existing);

        logAction(
                "UPDATE_CATEGORY"
        );

        return saved;
    }

    // DELETE
    public void deleteCategory(Long id) {

        if (!repository.existsById(id)) {
            throw new RuntimeException("Category not found with id : " + id);
        }

        try {

            repository.deleteById(id);

            logAction(
                    "DELETE_CATEGORY"
            );

        } catch (DataIntegrityViolationException e) {

            throw new RuntimeException(
                    "Impossible de supprimer cette catégorie car elle contient des produits."
            );
        }
    }

    // =========================
    // AUDIT
    // =========================

    private void logAction(String action) {

        String email =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication()
                        .getName();

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user != null) {

            auditLogService.save(
                    action,
                    user.getUsername(),
                    user.getEmail()
            );

        } else {

            auditLogService.save(
                    action,
                    email,
                    email
            );
        }
    }
}

