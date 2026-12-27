package com.ezzitouna.backend.controller;

import com.ezzitouna.backend.entity.Customization;
import com.ezzitouna.backend.service.CustomizationService;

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

@RestController
@RequestMapping("/customization")
@CrossOrigin(
        origins = "http://localhost:5173"
)
public class CustomizationController {

    private final CustomizationService service;

    public CustomizationController(
            CustomizationService service
    ) {

        this.service = service;

    }


    // ==========================
    // PUBLIC
    // CLIENT WEBSITE
    // ==========================

    @GetMapping("/public")
    public Customization getPublicCustomization() {

        return service.getCustomization();

    }


    // ==========================
    // ADMIN
    // ==========================

    @GetMapping
    public Customization getCustomization() {

        return service.getCustomization();

    }


    // ==========================
    // GET BY ID
    // ==========================

    @GetMapping("/{id}")
    public Customization getById(
            @PathVariable Long id
    ) {

        return service.getById(id);

    }


    // ==========================
    // CREATE
    // ==========================

    @PostMapping
    public Customization save(
            @RequestBody Customization customization
    ) {

        return service.save(customization);

    }


    // ==========================
    // UPDATE SANS ID (configuration unique)
    // ==========================
    @PutMapping
    public Customization updateCurrent(
            @RequestBody Customization customization
    ) {
        return service.update(null, customization);
    }
    // ==========================
    // UPDATE
    // ==========================

    @PutMapping("/{id}")
    public Customization update(
            @PathVariable Long id,
            @RequestBody Customization customization
    ) {

        return service.update(
                id,
                customization
        );

    }


    // ==========================
    // UPLOAD LOGO
    // ==========================

    @PostMapping("/upload-logo")
    public String uploadLogo(
            @RequestParam("file") MultipartFile file
    ) {

        return service.uploadImage(file);

    }


    // ==========================
    // UPLOAD BANNER
    // ==========================

    @PostMapping("/upload-banner")
    public String uploadBanner(
            @RequestParam("file") MultipartFile file
    ) {

        return service.uploadImage(file);

    }


    // ==========================
    // GET IMAGE
    // ==========================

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
        // Interdit de sortir du dossier images (ex : ../../)
        if (!imagePath.startsWith(Paths.get("images").toAbsolutePath().normalize())) {
            return ResponseEntity.notFound().build();
        }

        Resource resource =
                new UrlResource(
                        imagePath.toUri()
                );

        if (!resource.exists()
                || !resource.isReadable()) {

            return ResponseEntity
                    .notFound()
                    .build();

        }

        String contentType =
                Files.probeContentType(imagePath);

        if (contentType == null) {

            contentType =
                    "application/octet-stream";

        }

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_TYPE,
                        contentType
                )
                .body(resource);

    }


    // ==========================
    // DELETE
    // ==========================

    @DeleteMapping("/{id}")
    public void delete(
            @PathVariable Long id
    ) {

        service.delete(id);

    }

}
