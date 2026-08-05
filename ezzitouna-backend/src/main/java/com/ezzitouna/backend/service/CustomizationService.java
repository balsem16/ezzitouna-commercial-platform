package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Customization;
import com.ezzitouna.backend.repository.CustomizationRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class CustomizationService {

    private final CustomizationRepository repository;

    public CustomizationService(CustomizationRepository repository) {
        this.repository = repository;
    }

    // =========================
    // CREATE
    // =========================

    public Customization save(Customization customization) {

        if (repository.count() > 0) {
            return repository.findAll().get(0);
        }

        return repository.save(customization);
    }

    // =========================
    // GET CUSTOMIZATION
    // =========================

    public Customization getCustomization() {

        return repository.findAll()
                .stream()
                .findFirst()
                .orElse(null);

    }

    // =========================
    // GET BY ID
    // =========================

    public Customization getById(Long id) {

        return repository.findById(id)
                .orElse(null);

    }

    // =========================
    // UPDATE
    // =========================

    public Customization update(Long id, Customization customization) {

        Customization existing = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Customization not found"));

        existing.setLogo(customization.getLogo());

        existing.setBanner(customization.getBanner());

        existing.setPrimaryColor(customization.getPrimaryColor());

        existing.setFooter(customization.getFooter());

        existing.setFacebook(customization.getFacebook());

        existing.setInstagram(customization.getInstagram());

        existing.setLinkedin(customization.getLinkedin());

        existing.setYoutube(customization.getYoutube());

        existing.setWhatsapp(customization.getWhatsapp());

        existing.setAddress(customization.getAddress());

        existing.setPhone(customization.getPhone());

        existing.setEmail(customization.getEmail());

        existing.setGoogleMap(customization.getGoogleMap());

        return repository.save(existing);

    }

    // =========================
    // UPLOAD IMAGE
    // =========================

    public String uploadImage(MultipartFile file) {

        try {

            if (file == null || file.isEmpty()) {
                throw new RuntimeException("Aucune image sélectionnée");
            }

            Path uploadDirectory = Paths.get("images")
                    .toAbsolutePath()
                    .normalize();

            if (!Files.exists(uploadDirectory)) {
                Files.createDirectories(uploadDirectory);
            }

            String originalFileName = file.getOriginalFilename();

            String extension = "";

            if (originalFileName != null && originalFileName.contains(".")) {
                extension = originalFileName.substring(originalFileName.lastIndexOf("."));
            }

            String fileName = UUID.randomUUID() + extension;

            Path filePath = uploadDirectory.resolve(fileName);

            Files.copy(file.getInputStream(), filePath);

            return fileName;

        } catch (IOException e) {

            throw new RuntimeException(
                    "Erreur lors de l'upload de l'image",
                    e
            );

        }

    }

    // =========================
    // DELETE
    // =========================

    public void delete(Long id) {

        repository.deleteById(id);

    }

}
