package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.repository.ProductRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Système de recommandation hybride :
 *
 *  - Filtrage collaboratif "item-item" : deux produits achetés
 *    dans la même commande sont liés. Le lien est normalisé par
 *    la similarité cosinus : co(a,b) / sqrt(freq(a) * freq(b)).
 *  - Filtrage basé sur le contenu : même catégorie, prix proche.
 *  - Popularité (pour les nouveaux produits / démarrage à froid).
 *
 *  score = 0.55 * collaboratif + 0.25 * catégorie
 *        + 0.10 * prix proche + 0.10 * popularité
 */
@Service
public class RecommendationService {

    private static final double W_COLLAB = 0.55;
    private static final double W_CATEGORY = 0.25;
    private static final double W_PRICE = 0.10;
    private static final double W_POPULARITY = 0.10;

    private final AiDataLoader data;
    private final ProductRepository productRepository;

    public RecommendationService(AiDataLoader data, ProductRepository productRepository) {
        this.data = data;
        this.productRepository = productRepository;
    }


    // =========================================================
    // MODELE (calculé à chaque appel : données petites)
    // =========================================================

    private static class Model {
        final Map<Long, Integer> frequency = new HashMap<>();
        final Map<Long, Map<Long, Integer>> cooccurrence = new HashMap<>();
        final Map<Long, Integer> unitsSold = new HashMap<>();
        int maxUnits = 0;
    }

    private Model buildModel() {

        Model m = new Model();

        for (Order order : data.validOrders()) {

            Set<Long> ids = new HashSet<>();

            for (OrderItem item : order.getItems()) {

                if (item.getProduct() == null) continue;

                Long id = item.getProduct().getId();
                ids.add(id);
                m.unitsSold.merge(id, AiDataLoader.quantity(item), Integer::sum);
            }

            for (Long a : ids) {

                m.frequency.merge(a, 1, Integer::sum);

                for (Long b : ids) {
                    if (!a.equals(b)) {
                        m.cooccurrence
                                .computeIfAbsent(a, k -> new HashMap<>())
                                .merge(b, 1, Integer::sum);
                    }
                }
            }
        }

        for (int u : m.unitsSold.values()) {
            m.maxUnits = Math.max(m.maxUnits, u);
        }

        return m;
    }

    private static double cosine(Model m, Long a, Long b) {

        int co = m.cooccurrence.getOrDefault(a, Map.of()).getOrDefault(b, 0);

        if (co == 0) return 0.0;

        double fa = m.frequency.getOrDefault(a, 0);
        double fb = m.frequency.getOrDefault(b, 0);

        return fa == 0 || fb == 0 ? 0.0 : co / Math.sqrt(fa * fb);
    }

    private static boolean sellable(Product p) {

        return !Boolean.FALSE.equals(p.getAvailable())
                && p.getQuantity() != null
                && p.getQuantity() > 0;
    }

    private static Long categoryId(Product p) {

        return p.getCategory() == null ? null : p.getCategory().getId();
    }

    private static double priceSimilarity(Product a, Product b) {

        double pa = a.getPrice() == null ? 0 : a.getPrice();
        double pb = b.getPrice() == null ? 0 : b.getPrice();
        double max = Math.max(pa, pb);

        return max <= 0 ? 0.0 : 1.0 - Math.abs(pa - pb) / max;
    }

    private static Map<String, Object> result(Product p, double score, String reason) {

        Map<String, Object> r = new LinkedHashMap<>();
        r.put("product", p);
        r.put("score", AiDataLoader.round(score, 3));
        r.put("reason", reason);
        return r;
    }


    // =========================================================
    // PRODUITS SIMILAIRES / ACHETES ENSEMBLE
    // =========================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> forProduct(Long productId, int limit) {

        Product source = productRepository.findById(productId).orElse(null);

        if (source == null) {
            return List.of();
        }

        return rank(List.of(source), limit);
    }


    // =========================================================
    // RECOMMANDATIONS POUR UN PANIER
    // =========================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> forCart(List<Long> productIds, int limit) {

        if (productIds == null || productIds.isEmpty()) {
            return trending(limit);
        }

        List<Product> sources = productRepository.findAllById(productIds);

        if (sources.isEmpty()) {
            return trending(limit);
        }

        return rank(sources, limit);
    }


    private List<Map<String, Object>> rank(List<Product> sources, int limit) {

        Model m = buildModel();

        Set<Long> exclude = new HashSet<>();
        for (Product s : sources) exclude.add(s.getId());

        List<Map<String, Object>> scored = new ArrayList<>();

        for (Product candidate : productRepository.findAll()) {

            if (exclude.contains(candidate.getId()) || !sellable(candidate)) continue;

            double collab = 0, category = 0, price = 0;

            for (Product s : sources) {
                collab = Math.max(collab, cosine(m, s.getId(), candidate.getId()));
                if (categoryId(s) != null && categoryId(s).equals(categoryId(candidate))) {
                    category = 1.0;
                }
                price = Math.max(price, priceSimilarity(s, candidate));
            }

            double popularity = m.maxUnits == 0
                    ? 0.0
                    : m.unitsSold.getOrDefault(candidate.getId(), 0) / (double) m.maxUnits;

            double score = W_COLLAB * collab
                    + W_CATEGORY * category
                    + W_PRICE * price
                    + W_POPULARITY * popularity;

            String reason;

            if (collab > 0) {
                reason = "Souvent acheté ensemble";
            } else if (category > 0) {
                reason = "Même catégorie";
            } else if (popularity > 0.3) {
                reason = "Populaire";
            } else {
                reason = "Vous aimerez aussi";
            }

            scored.add(result(candidate, score, reason));
        }

        scored.sort((a, b) -> Double.compare((Double) b.get("score"), (Double) a.get("score")));

        return scored.subList(0, Math.min(limit, scored.size()));
    }


    // =========================================================
    // TENDANCES : ventes récentes avec décroissance exponentielle
    // poids = quantité * exp(-âge_en_jours / 10)
    // =========================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> trending(int limit) {

        LocalDateTime now = LocalDateTime.now();

        Map<Long, Double> heat = new HashMap<>();

        for (Order order : data.validOrders()) {

            double ageDays = Math.max(0, Duration.between(order.getDateCommande(), now).toHours() / 24.0);

            if (ageDays > 60) continue;

            double decay = Math.exp(-ageDays / 10.0);

            for (OrderItem item : order.getItems()) {
                if (item.getProduct() != null) {
                    heat.merge(item.getProduct().getId(), AiDataLoader.quantity(item) * decay, Double::sum);
                }
            }
        }

        double max = heat.values().stream().mapToDouble(Double::doubleValue).max().orElse(0);

        List<Product> products = new ArrayList<>(productRepository.findAll());
        products.removeIf(p -> !sellable(p));

        // Les produits sans ventes récentes passent après, les plus récents d'abord
        products.sort((a, b) -> {
            int c = Double.compare(heat.getOrDefault(b.getId(), 0.0), heat.getOrDefault(a.getId(), 0.0));
            return c != 0 ? c : Long.compare(b.getId(), a.getId());
        });

        List<Map<String, Object>> result = new ArrayList<>();

        for (Product p : products) {

            if (result.size() >= limit) break;

            double h = heat.getOrDefault(p.getId(), 0.0);

            result.add(result(
                    p,
                    max == 0 ? 0.0 : h / max,
                    h > 0 ? "Tendance" : "Nouveauté"
            ));
        }

        return result;
    }
}
