package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.service.ProductService;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/products")
@CrossOrigin(origins = "http://localhost:5173")
public class ProductController {

    private final ProductService service;

    public ProductController(
            ProductService service
    ) {
        this.service = service;
    }

    // =====================================================
    // GET ALL PRODUCTS
    // =====================================================

    @GetMapping
    public List<Product> getAllProducts() {

        return service.getAllProducts();
    }

    // =====================================================
    // GET PRODUCT BY ID
    // =====================================================

    @GetMapping("/{id}")
    public Product getProduct(
            @PathVariable Long id
    ) {

        return service.getProductById(id);
    }

    // =====================================================
    // GET AVAILABLE PRODUCTS
    // =====================================================

    @GetMapping("/available")
    public List<Product> getAvailableProducts() {

        return service.getAvailableProducts();
    }

    // =====================================================
    // GET PROMOTION PRODUCTS
    // =====================================================

    @GetMapping("/promotions")
    public List<Product> getPromotionProducts() {

        return service.getPromotionProducts();
    }

    // =====================================================
    // SEARCH PRODUCT
    // =====================================================

    @GetMapping("/search")
    public List<Product> searchProduct(
            @RequestParam String name
    ) {

        return service.searchByName(name);
    }

    // =====================================================
    // ADD PRODUCT
    // =====================================================

    @PostMapping
    public Product addProduct(
            @RequestBody Product product
    ) {

        return service.saveProduct(product);
    }

    // =====================================================
    // UPLOAD PRODUCT IMAGE
    // =====================================================

    @PostMapping("/upload-image")
    public String uploadImage(
            @RequestParam("file") MultipartFile file
    ) {

        return service.uploadImage(file);
    }

    // =====================================================
    // GET PRODUCT IMAGE
    // =====================================================

    @GetMapping("/images/{fileName}")
    public ResponseEntity<Resource> getImage(
            @PathVariable String fileName
    ) throws IOException {

        Path imagePath =
                Paths.get("images")
                        .toAbsolutePath()
                        .normalize()
                        .resolve(fileName)
                        .normalize();

        Resource resource =
                new UrlResource(
                        imagePath.toUri()
                );

        if (
                !resource.exists()
                        ||
                        !resource.isReadable()
        ) {

            return ResponseEntity
                    .notFound()
                    .build();
        }

        String contentType =
                Files.probeContentType(
                        imagePath
                );

        if (contentType == null) {

            contentType =
                    "application/octet-stream";
        }

        return ResponseEntity
                .ok()
                .header(
                        HttpHeaders.CONTENT_TYPE,
                        contentType
                )
                .body(resource);
    }

    // =====================================================
    // UPDATE PRODUCT
    // =====================================================

    @PutMapping("/{id}")
    public Product updateProduct(
            @PathVariable Long id,
            @RequestBody Product product
    ) {

        return service.updateProduct(
                id,
                product
        );
    }

    // =====================================================
    // UPDATE STOCK
    // =====================================================

    @PutMapping("/{id}/stock")
    public Product updateStock(
            @PathVariable Long id,
            @RequestParam Integer quantity
    ) {

        return service.updateStock(
                id,
                quantity
        );
    }

    // =====================================================
    // ACTIVATE PROMOTION
    // =====================================================

    @PutMapping("/{id}/promotion")
    public Product activatePromotion(
            @PathVariable Long id,
            @RequestBody PromotionRequest request
    ) {

        return service.activatePromotion(
                id,
                request.getPercentage(),
                request.getStartDate(),
                request.getEndDate()
        );
    }

    // =====================================================
    // STOP PROMOTION
    // =====================================================

    @PutMapping("/{id}/promotion/stop")
    public Product stopPromotion(
            @PathVariable Long id
    ) {

        return service.stopPromotion(id);
    }

    // =====================================================
    // DELETE PRODUCT
    // =====================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(
            @PathVariable Long id
    ) {

        try {

            service.deleteProduct(id);

            return ResponseEntity.ok(
                    "Product deleted successfully"
            );

        } catch (RuntimeException e) {

            return ResponseEntity
                    .status(409)
                    .body(e.getMessage());
        }
    }

    // =====================================================
    // PROMOTION REQUEST DTO
    // =====================================================

    public static class PromotionRequest {

        private Double percentage;

        private LocalDateTime startDate;

        private LocalDateTime endDate;

        public PromotionRequest() {
        }

        public Double getPercentage() {
            return percentage;
        }

        public void setPercentage(
                Double percentage
        ) {
            this.percentage = percentage;
        }

        public LocalDateTime getStartDate() {
            return startDate;
        }

        public void setStartDate(
                LocalDateTime startDate
        ) {
            this.startDate = startDate;
        }

        public LocalDateTime getEndDate() {
            return endDate;
        }

        public void setEndDate(
                LocalDateTime endDate
        ) {
            this.endDate = endDate;
        }
    }
}