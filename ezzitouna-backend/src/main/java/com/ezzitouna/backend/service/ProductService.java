package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.entity.User;
import com.ezzitouna.backend.repository.OrderItemRepository;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    public ProductService(
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository,
            AuditLogService auditLogService,
            UserRepository userRepository
    ) {
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
    }

    // =====================================================
    // GET ALL PRODUCTS
    // =====================================================

    public List<Product> getAllProducts() {

        return productRepository.findAll();
    }

    // =====================================================
    // GET PRODUCT BY ID
    // =====================================================

    public Product getProductById(Long id) {

        return productRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Product not found with id : " + id
                        )
                );
    }

    // =====================================================
    // GET AVAILABLE PRODUCTS
    // =====================================================

    public List<Product> getAvailableProducts() {

        return productRepository.findByAvailableTrue();
    }

    // =====================================================
    // GET PROMOTION PRODUCTS
    // =====================================================

    public List<Product> getPromotionProducts() {

        List<Product> products =
                productRepository.findAll();

        LocalDateTime now =
                LocalDateTime.now();

        return products.stream()
                .filter(product ->
                        isPromotionActive(
                                product,
                                now
                        )
                )
                .toList();
    }

    // =====================================================
    // ADD PRODUCT
    // =====================================================

    public Product saveProduct(Product product) {

        // Default values
        if (product.getAvailable() == null) {
            product.setAvailable(true);
        }

        if (product.getPromotionActive() == null) {
            product.setPromotionActive(false);
        }

        if (product.getPromotionPercentage() == null) {
            product.setPromotionPercentage(0.0);
        }

        Product saved =
                productRepository.save(product);

        logAction("CREATE_PRODUCT");

        return saved;
    }

    // =====================================================
    // UPLOAD PRODUCT IMAGE
    // =====================================================

    public String uploadImage(
            MultipartFile file
    ) {

        try {

            if (file == null || file.isEmpty()) {

                throw new RuntimeException(
                        "Aucune image sélectionnée"
                );
            }

            Path uploadDirectory =
                    Paths.get("images")
                            .toAbsolutePath()
                            .normalize();

            if (!Files.exists(uploadDirectory)) {

                Files.createDirectories(
                        uploadDirectory
                );
            }

            String originalFileName =
                    file.getOriginalFilename();

            String extension = "";

            if (
                    originalFileName != null
                            &&
                            originalFileName.contains(".")
            ) {

                extension =
                        originalFileName.substring(
                                originalFileName.lastIndexOf(".")
                        );
            }

            String fileName =
                    UUID.randomUUID()
                            + extension;

            Path filePath =
                    uploadDirectory.resolve(
                            fileName
                    );

            Files.copy(
                    file.getInputStream(),
                    filePath
            );

            logAction(
                    "UPLOAD_PRODUCT_IMAGE"
            );

            return fileName;

        } catch (IOException e) {

            throw new RuntimeException(
                    "Erreur lors de l'upload de l'image",
                    e
            );
        }
    }

    // =====================================================
    // UPDATE PRODUCT
    // =====================================================

    public Product updateProduct(
            Long id,
            Product product
    ) {

        Product existingProduct =
                productRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Product not found with id : "
                                                + id
                                )
                        );

        existingProduct.setName(
                product.getName()
        );

        existingProduct.setDescription(
                product.getDescription()
        );

        existingProduct.setPrice(
                product.getPrice()
        );

        existingProduct.setImage(
                product.getImage()
        );

        existingProduct.setReference(
                product.getReference()
        );

        existingProduct.setQuantity(
                product.getQuantity()
        );

        existingProduct.setAvailable(
                product.getAvailable()
        );

        existingProduct.setCategory(
                product.getCategory()
        );

        Product saved =
                productRepository.save(
                        existingProduct
                );

        logAction(
                "UPDATE_PRODUCT"
        );

        return saved;
    }

    // =====================================================
    // UPDATE STOCK
    // =====================================================

    public Product updateStock(
            Long id,
            Integer quantity
    ) {

        Product product =
                productRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Product not found"
                                )
                        );

        if (quantity == null || quantity < 0) {

            throw new RuntimeException(
                    "Quantity must be greater than or equal to 0"
            );
        }

        product.setQuantity(
                quantity
        );

        Product saved =
                productRepository.save(
                        product
                );

        logAction(
                "UPDATE_PRODUCT_STOCK"
        );

        return saved;
    }

    // =====================================================
    // ACTIVATE PROMOTION
    // =====================================================

    public Product activatePromotion(
            Long id,
            Double percentage,
            LocalDateTime startDate,
            LocalDateTime endDate
    ) {

        Product product =
                productRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Product not found"
                                )
                        );

        // -------------------------------------------------
        // VALIDATE PERCENTAGE
        // -------------------------------------------------

        if (
                percentage == null
                        ||
                        percentage <= 0
                        ||
                        percentage >= 100
        ) {

            throw new RuntimeException(
                    "Promotion percentage must be between 0 and 100"
            );
        }

        // -------------------------------------------------
        // START DATE
        // -------------------------------------------------

        if (startDate == null) {

            startDate =
                    LocalDateTime.now();
        }

        // -------------------------------------------------
        // END DATE
        // -------------------------------------------------

        if (
                endDate == null
                        ||
                        !endDate.isAfter(startDate)
        ) {

            throw new RuntimeException(
                    "Promotion end date must be after start date"
            );
        }

        // -------------------------------------------------
        // CHECK PRICE
        // -------------------------------------------------

        if (
                product.getPrice() == null
                        ||
                        product.getPrice() <= 0
        ) {

            throw new RuntimeException(
                    "Product price must be greater than 0"
            );
        }

        // -------------------------------------------------
        // CALCULATE PROMOTION PRICE
        // -------------------------------------------------

        double promotionPrice =
                product.getPrice()
                        -
                        (
                                product.getPrice()
                                        * percentage
                                        / 100
                        );

        // Round to 2 decimals
        promotionPrice =
                Math.round(
                        promotionPrice * 100.0
                ) / 100.0;

        // -------------------------------------------------
        // SAVE PROMOTION
        // -------------------------------------------------

        product.setPromotionPercentage(
                percentage
        );

        product.setPromotionPrice(
                promotionPrice
        );

        product.setPromotionStartDate(
                startDate
        );

        product.setPromotionEndDate(
                endDate
        );

        product.setPromotionActive(
                true
        );

        Product saved =
                productRepository.save(
                        product
                );

        // -------------------------------------------------
        // AUDIT
        // -------------------------------------------------

        logAction(
                "ACTIVATE_PRODUCT_PROMOTION"
        );

        return saved;
    }

    // =====================================================
    // STOP PROMOTION
    // =====================================================

    public Product stopPromotion(
            Long id
    ) {

        Product product =
                productRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Product not found"
                                )
                        );

        product.setPromotionActive(
                false
        );

        Product saved =
                productRepository.save(
                        product
                );

        logAction(
                "STOP_PRODUCT_PROMOTION"
        );

        return saved;
    }

    // =====================================================
    // CHECK PROMOTION
    // =====================================================

    private boolean isPromotionActive(
            Product product,
            LocalDateTime now
    ) {

        if (
                product.getPromotionActive() == null
                        ||
                        !product.getPromotionActive()
        ) {

            return false;
        }

        if (
                product.getPromotionStartDate() == null
                        ||
                        product.getPromotionEndDate() == null
        ) {

            return false;
        }

        return
                !now.isBefore(
                        product.getPromotionStartDate()
                )
                        &&
                        !now.isAfter(
                                product.getPromotionEndDate()
                        );
    }

    // =====================================================
    // DELETE PRODUCT
    // =====================================================

    public void deleteProduct(
            Long id
    ) {

        Product product =
                productRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Product not found with id : "
                                                + id
                                )
                        );

        // Product exists in an order
        if (
                orderItemRepository
                        .existsByProductId(id)
        ) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete this product because it exists in orders"
            );
        }

        productRepository.delete(
                product
        );

        logAction(
                "DELETE_PRODUCT"
        );
    }

    // =====================================================
    // SEARCH PRODUCT
    // =====================================================

    public List<Product> searchByName(
            String name
    ) {

        return productRepository
                .findByNameContainingIgnoreCase(
                        name
                );
    }

    // =====================================================
    // AUDIT
    // =====================================================

    private void logAction(
            String action
    ) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        // No authenticated user
        if (
                authentication == null
                        ||
                        !authentication.isAuthenticated()
                        ||
                        "anonymousUser".equals(
                                authentication.getPrincipal()
                        )
        ) {

            return;
        }

        String email =
                authentication.getName();

        User user =
                userRepository
                        .findByEmail(email)
                        .orElse(null);

        if (user != null) {

            auditLogService.save(
                    action,
                    user.getUsername(),
                    user.getEmail()
            );
        }
    }
}