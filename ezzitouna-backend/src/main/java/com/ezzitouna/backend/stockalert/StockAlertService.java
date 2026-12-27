package com.ezzitouna.backend.stockalert;

import com.ezzitouna.backend.contact.MailService;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.notification.NotificationService;
import com.ezzitouna.backend.repository.ProductRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

/**
 * « Prévenez-moi quand il revient » :
 *  1. le client laisse son email sur un produit en rupture ;
 *  2. toutes les 2 minutes, les demandes dont le produit est revenu en
 *     stock reçoivent un email (quel que soit le moyen du réassort :
 *     mouvement de stock, modification du produit, commande annulée…).
 */
@Service
public class StockAlertService {

    private static final Logger log = LoggerFactory.getLogger(StockAlertService.class);
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]+\\.[^@\\s]{2,}$");
    private static final int MAX_PENDING_PER_EMAIL = 20;

    private final StockAlertRepository repository;
    private final ProductRepository productRepository;
    private final MailService mailService;
    private final NotificationService notificationService;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public StockAlertService(StockAlertRepository repository, ProductRepository productRepository,
                             MailService mailService, NotificationService notificationService) {
        this.repository = repository;
        this.productRepository = productRepository;
        this.mailService = mailService;
        this.notificationService = notificationService;
    }


    @Transactional
    public void subscribe(Long productId, String rawEmail) {

        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
        if (email.length() > 120 || !EMAIL.matcher(email).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Adresse email invalide.");
        }
        if (productId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Produit manquant.");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produit introuvable."));

        boolean inStock = product.getQuantity() != null && product.getQuantity() > 0
                && !Boolean.FALSE.equals(product.getAvailable());
        if (inStock) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce produit est disponible : vous pouvez le commander.");
        }

        // Déjà inscrit : on répond OK sans doublon
        if (repository.existsByProductIdAndEmailIgnoreCaseAndNotifiedAtIsNull(productId, email)) return;

        if (repository.countByEmailIgnoreCaseAndNotifiedAtIsNull(email) >= MAX_PENDING_PER_EMAIL) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Trop de demandes en attente pour cette adresse.");
        }

        StockAlert alert = new StockAlert();
        alert.setEmail(email);
        alert.setProduct(product);
        repository.save(alert);
    }


    /** Nombre de clients en attente, par produit (page Stock de l'admin). */
    @Transactional(readOnly = true)
    public Map<String, Object> pendingSummary() {
        Map<Long, Long> byProduct = new LinkedHashMap<>();
        long total = 0;
        for (Object[] row : repository.countPendingByProduct()) {
            long n = ((Number) row[1]).longValue();
            byProduct.put((Long) row[0], n);
            total += n;
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("byProduct", byProduct);
        out.put("pending", total);
        out.put("notified", repository.countByNotifiedAtIsNotNull());
        out.put("mailConfigured", mailService.isConfigured());
        return out;
    }


    /** Envoie les emails des produits revenus en stock. */
    @Scheduled(fixedDelayString = "${app.stock-alert.check-ms:120000}", initialDelayString = "${app.stock-alert.initial-delay-ms:60000}")
    @Transactional
    public void notifyBackInStock() {

        // Sans compte email, on garde les demandes pour plus tard
        if (!mailService.isConfigured()) return;

        List<StockAlert> ready = repository.findReadyToNotify();
        if (ready.isEmpty()) return;

        Map<String, Integer> perProduct = new LinkedHashMap<>();

        for (StockAlert alert : ready) {
            Product p = alert.getProduct();
            String link = frontendUrl + "/product/" + p.getId();
            String name = p.getName() == null ? "votre produit" : p.getName();

            String plain = "Bonne nouvelle : « " + name + " » est de nouveau disponible chez Ezzitouna.\n"
                    + "Commandez-le ici : " + link + "\n\n"
                    + "Vous recevez ce message car vous avez demandé à être prévenu(e). Il n'y aura pas d'autre email.";
            String html = MailService.layout(
                    "<p>Bonne nouvelle !</p>"
                    + "<p><strong>" + MailService.esc(name) + "</strong> est de nouveau disponible.</p>"
                    + "<p><a href=\"" + MailService.esc(link) + "\" style=\"display:inline-block;background:#4F6332;color:#fff;"
                    + "padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold\">Voir le produit</a></p>"
                    + "<p style=\"color:#6D7262;font-size:13px\">Vous recevez ce message car vous avez demandé à être prévenu(e). "
                    + "Il n'y aura pas d'autre email pour ce produit.</p>");

            mailService.sendAsync(alert.getEmail(), "« " + name + " » est de retour en stock", plain, html, null);
            alert.setNotifiedAt(LocalDateTime.now());
            perProduct.merge(name, 1, Integer::sum);
        }

        perProduct.forEach((name, n) -> notificationService.notify(
                "STOCK_ALERT_SENT",
                "Clients prévenus",
                n + (n > 1 ? " clients ont été prévenus" : " client a été prévenu") + " du retour de « " + name + " »",
                "/stock"));

        log.info("Alertes retour en stock envoyées : {}", ready.size());
    }
}
