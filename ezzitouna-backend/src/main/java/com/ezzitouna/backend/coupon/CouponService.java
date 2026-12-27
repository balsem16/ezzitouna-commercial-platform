package com.ezzitouna.backend.coupon;

import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CouponService {

    private final CouponRepository repository;

    public CouponService(CouponRepository repository) {
        this.repository = repository;
    }

    /** Résultat de l'application d'un code sur un sous-total. */
    public record Applied(Coupon coupon, double discount, String message) {
        public boolean ok() {
            return coupon != null && discount > 0;
        }
    }

    /**
     * Calcule la remise d'un code pour un sous-total.
     * Ne lève pas d'erreur : renvoie un message clair si le code ne s'applique pas.
     */
    @Transactional(readOnly = true)
    public Applied apply(String rawCode, double subtotal) {

        String code = normalize(rawCode);

        if (code == null) {
            return new Applied(null, 0, null);
        }

        Coupon c = repository.findByCodeIgnoreCase(code).orElse(null);

        String problem = problem(c, subtotal, LocalDateTime.now());

        if (problem != null) {
            return new Applied(null, 0, problem);
        }

        return new Applied(c, discount(c, subtotal), "Code " + c.getCode() + " appliqué.");
    }

    /** Pourquoi le code n'est pas utilisable (null = utilisable). */
    static String problem(Coupon c, double subtotal, LocalDateTime now) {
        if (c == null || !Boolean.TRUE.equals(c.getActive())) {
            return "Ce code promo n'existe pas.";
        }
        if (c.getStartsAt() != null && now.isBefore(c.getStartsAt())) {
            return "Ce code promo n'est pas encore actif.";
        }
        if (c.getEndsAt() != null && now.isAfter(c.getEndsAt())) {
            return "Ce code promo a expiré.";
        }
        int max = c.getMaxUses() == null ? 0 : c.getMaxUses();
        int used = c.getUsedCount() == null ? 0 : c.getUsedCount();
        if (max > 0 && used >= max) {
            return "Ce code promo a déjà été utilisé le nombre maximum de fois.";
        }
        double min = c.getMinSubtotal() == null ? 0 : c.getMinSubtotal();
        if (min > 0 && subtotal < min) {
            return String.format(java.util.Locale.FRANCE, "Ce code est valable à partir de %.3f DT d'achat.", min);
        }
        return null;
    }

    /** Montant de la remise, jamais plus que le sous-total. */
    static double discount(Coupon c, double subtotal) {
        double v = c.getValue() == null ? 0 : c.getValue();
        double d = "FIXED".equals(c.getType()) ? v : subtotal * v / 100.0;
        return PriceUtils.round(Math.max(0, Math.min(d, subtotal)));
    }

    /** Une commande a utilisé le code. */
    @Transactional
    public void markUsed(Coupon c) {
        c.setUsedCount((c.getUsedCount() == null ? 0 : c.getUsedCount()) + 1);
        repository.save(c);
    }


    // ---------------- ADMIN ----------------

    public List<Coupon> all() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Coupon save(Long id, Coupon in) {

        Coupon c = id == null ? new Coupon()
                : repository.findById(id).orElseThrow(() -> new RuntimeException("Code promo introuvable."));

        String code = normalize(in.getCode());
        if (code == null || !code.matches("^[A-Z0-9_-]{3,40}$")) {
            throw new RuntimeException("Code invalide : 3 à 40 lettres, chiffres, - ou _ (ex : AID2026).");
        }
        repository.findByCodeIgnoreCase(code).ifPresent(other -> {
            if (!other.getId().equals(c.getId())) throw new RuntimeException("Ce code existe déjà.");
        });

        String type = "FIXED".equals(in.getType()) ? "FIXED" : "PERCENT";
        double value = in.getValue() == null ? 0 : in.getValue();
        if (value <= 0 || ("PERCENT".equals(type) && value > 90)) {
            throw new RuntimeException("PERCENT".equals(type)
                    ? "La remise doit être entre 1 et 90 %."
                    : "Le montant de la remise doit être positif.");
        }
        if (in.getStartsAt() != null && in.getEndsAt() != null && in.getEndsAt().isBefore(in.getStartsAt())) {
            throw new RuntimeException("La date de fin est avant la date de début.");
        }

        c.setCode(code);
        c.setType(type);
        c.setValue(PriceUtils.round(value));
        c.setMinSubtotal(in.getMinSubtotal() == null ? 0.0 : Math.max(0, in.getMinSubtotal()));
        c.setStartsAt(in.getStartsAt());
        c.setEndsAt(in.getEndsAt());
        c.setMaxUses(in.getMaxUses() == null ? 0 : Math.max(0, in.getMaxUses()));
        c.setActive(in.getActive() == null || in.getActive());
        c.setDescription(in.getDescription());
        if (c.getUsedCount() == null) c.setUsedCount(0);

        return repository.save(c);
    }

    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
    }

    static String normalize(String code) {
        if (code == null) return null;
        String c = code.trim().toUpperCase().replace(" ", "");
        return c.isEmpty() ? null : c;
    }
}
