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
            return getCustomization();
        }

        return repository.save(customization);
    }

    // =========================
    // GET CUSTOMIZATION
    // =========================
    // Crée une configuration par défaut si la table est vide :
    // la page "Personnalisation" fonctionne toujours.
    // =========================

    // Valeurs par défaut (application.properties) si l'admin n'a rien saisi
    @org.springframework.beans.factory.annotation.Value("${app.order.shipping-fee:7.0}")
    private double defaultShippingFee;

    @org.springframework.beans.factory.annotation.Value("${app.order.free-shipping-threshold:0}")
    private double defaultFreeShippingThreshold;

    /** Frais de livraison en vigueur (DT). */
    public double shippingFee() {
        Double v = getCustomization().getShippingFee();
        return v != null && v >= 0 ? v : defaultShippingFee;
    }

    /** Seuil de livraison gratuite en vigueur (0 = jamais gratuite). */
    public double freeShippingThreshold() {
        Double v = getCustomization().getFreeShippingThreshold();
        return v != null && v >= 0 ? v : defaultFreeShippingThreshold;
    }

    /** Délai de livraison affiché. */
    public String deliveryDelay() {
        String d = getCustomization().getDeliveryDelay();
        return d == null || d.isBlank() ? "24 à 72 h" : d;
    }

    /** Frais pour un sous-total donné. */
    public double shippingFor(double subtotal) {
        double threshold = freeShippingThreshold();
        if (threshold > 0 && subtotal >= threshold) return 0;
        return shippingFee();
    }

    // Toujours la même ligne (id le plus petit) : sans tri, PostgreSQL peut
    // renvoyer une autre ligne après une modification s'il y en a plusieurs,
    // et le site client n'affichait alors pas les changements de l'admin.
    // "synchronized" : deux premières visites simultanées ne créent qu'une ligne.
    public synchronized Customization getCustomization() {

        return repository.findFirstByOrderByIdAsc()
                .orElseGet(() -> {
                    Customization c = new Customization();
                    c.setPrimaryColor("#4F6332");
                    c.setFooter("Ezzitouna Commercial");
                    return repository.save(c);
                });
    }


    // =========================
    // GET BY ID
    // =========================

    public Customization getById(Long id) {

        return repository.findById(id)
                .orElse(null);
    }


    // =========================
    // UPDATE (avec ou sans id)
    // =========================

    public Customization update(Long id, Customization customization) {

        Customization existing = id == null
                ? getCustomization()
                : repository.findById(id).orElseGet(this::getCustomization);

        existing.setLogo(blankToNull(customization.getLogo()));
        existing.setBanner(blankToNull(customization.getBanner()));
        existing.setPrimaryColor(color(customization.getPrimaryColor()));
        existing.setFooter(blankToNull(customization.getFooter()));
        existing.setFacebook(url(customization.getFacebook(), "Facebook"));
        existing.setInstagram(url(customization.getInstagram(), "Instagram"));
        existing.setLinkedin(url(customization.getLinkedin(), "LinkedIn"));
        existing.setYoutube(url(customization.getYoutube(), "YouTube"));
        existing.setWhatsapp(phoneOrUrl(customization.getWhatsapp(), "WhatsApp"));
        existing.setAddress(blankToNull(customization.getAddress()));
        existing.setPhone(phone(customization.getPhone()));
        existing.setEmail(email(customization.getEmail()));
        existing.setGoogleMap(mapUrl(customization.getGoogleMap()));
        existing.setShippingFee(amount(customization.getShippingFee(), "Frais de livraison", 200));
        existing.setFreeShippingThreshold(amount(customization.getFreeShippingThreshold(), "Seuil de livraison gratuite", 100000));
        String delay = blankToNull(customization.getDeliveryDelay());
        existing.setDeliveryDelay(delay == null ? null : (delay.length() > 60 ? delay.substring(0, 60) : delay));

        return repository.save(existing);
    }


    // =========================
    // VALIDATION
    // =========================

    private static Double amount(Double v, String label, double max) {
        if (v == null) return null;
        if (v < 0 || v > max || v.isNaN()) {
            throw new RuntimeException(label + " invalide (entre 0 et " + (int) max + " DT).");
        }
        return Math.round(v * 1000) / 1000.0;
    }

    private static String blankToNull(String v) {
        if (v == null) return null;
        String t = v.trim();
        return t.isEmpty() ? null : t;
    }

    private static String color(String v) {
        String c = blankToNull(v);
        if (c == null) return null;
        if (!c.matches("^#[0-9a-fA-F]{6}$")) {
            throw new RuntimeException("Couleur invalide : utilisez le format #RRGGBB.");
        }
        return c.toUpperCase();
    }

    private static String email(String v) {
        String e = blankToNull(v);
        if (e == null) return null;
        if (!e.matches("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$")) {
            throw new RuntimeException("Email invalide : " + e);
        }
        return e;
    }

    private static String phone(String v) {
        String p = blankToNull(v);
        if (p == null) return null;
        String digits = p.replaceAll("[\\s.\\-()]", "");
        if (!digits.matches("^(\\+216|00216)?\\d{8}$")) {
            throw new RuntimeException("Téléphone invalide : 8 chiffres, ex. +216 98 193 223.");
        }
        return p;
    }

    private static String url(String v, String label) {
        String u = blankToNull(v);
        if (u == null) return null;
        if (!u.startsWith("http://") && !u.startsWith("https://")) {
            u = "https://" + u;
        }
        if (!u.matches("^https?://[^\\s]+\\.[^\\s]+$")) {
            throw new RuntimeException("Lien " + label + " invalide.");
        }
        return u;
    }

    private static String phoneOrUrl(String v, String label) {
        String w = blankToNull(v);
        if (w == null) return null;
        if (w.startsWith("http")) return url(w, label);
        return phone(w);
    }

    /** Accepte un lien Google Maps "embed" ou tout le code <iframe ...>. */
    private static String mapUrl(String v) {
        String m = blankToNull(v);
        if (m == null) return null;
        java.util.regex.Matcher src = java.util.regex.Pattern
                .compile("src=[\"']([^\"']+)[\"']")
                .matcher(m);
        if (src.find()) {
            m = src.group(1);
        }
        if (!m.startsWith("https://www.google.com/maps/embed") && !m.startsWith("https://maps.google.com")) {
            throw new RuntimeException("Carte invalide : collez le lien « Intégrer une carte » de Google Maps.");
        }
        return m;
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

            // Seulement des images classiques (pas de SVG : il peut contenir du script)
            String ext = extension.toLowerCase();
            if (!java.util.List.of(".png", ".jpg", ".jpeg", ".webp", ".gif").contains(ext)) {
                throw new RuntimeException("Format d'image non accepté (PNG, JPG, WEBP ou GIF).");
            }

            String fileName = UUID.randomUUID() + ext;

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
