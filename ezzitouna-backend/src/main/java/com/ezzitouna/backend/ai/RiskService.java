package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Score de risque d'annulation / de refus à la livraison
 * (important pour le paiement à la livraison).
 *
 * Variables (features) calculées pour chaque commande avec
 * UNIQUEMENT l'historique antérieur du même client :
 *
 *   x1 nouveau client                 (0/1)
 *   x2 taux d'annulation passé        (0..1)
 *   x3 montant / panier moyen boutique (ratio, plafonné à 5)
 *   x4 autres commandes en attente    (0/1)
 *   x5 adresse courte (< 15 car.)     (0/1)
 *   x6 pas d'email                    (0/1)
 *   x7 commande de nuit (0h-6h)       (0/1)
 *   x8 grosse quantité (>= 10)        (0/1)
 *
 * Modèle :
 *  - si l'historique contient au moins 20 commandes terminées avec
 *    des livrées ET des annulées : RÉGRESSION LOGISTIQUE entraînée
 *    par descente de gradient (régularisation L2) ;
 *  - sinon : règles expertes pondérées (modèle explicable).
 *
 * Dans les deux cas, les raisons principales sont renvoyées.
 */
@Service
public class RiskService {

    private static final String[] FEATURE_LABELS = {
            "Nouveau client",
            "A déjà annulé des commandes",
            "Montant inhabituellement élevé",
            "Plusieurs commandes en attente",
            "Adresse très courte",
            "Pas d'email",
            "Commande passée la nuit",
            "Grosse quantité d'un produit"
    };

    // Poids des règles expertes (sur 100)
    private static final double[] RULE_WEIGHTS = {10, 50, 8, 15, 10, 5, 5, 10};

    private static final int MIN_TRAINING = 20;

    private final AiDataLoader data;

    public RiskService(AiDataLoader data) {
        this.data = data;
    }


    // =========================================================
    // FEATURES
    // =========================================================

    private static double[] features(Order o, List<Order> previous, double avgBasket, int pendingOthers) {

        int prevValid = 0, prevCancelled = 0;

        for (Order p : previous) {
            if ("ANNULEE".equals(AiDataLoader.status(p))) prevCancelled++;
            else prevValid++;
        }

        int maxQty = 0;
        for (OrderItem item : o.getItems()) maxQty = Math.max(maxQty, AiDataLoader.quantity(item));

        double ratio = avgBasket <= 0 ? 1 : AiDataLoader.total(o) / avgBasket;

        int hour = o.getDateCommande().getHour();

        return new double[]{
                previous.isEmpty() ? 1 : 0,
                (prevValid + prevCancelled) == 0 ? 0 : prevCancelled / (double) (prevValid + prevCancelled),
                Math.min(5, ratio) / 5.0,
                pendingOthers > 0 ? 1 : 0,
                o.getAdresseLivraison() == null || o.getAdresseLivraison().trim().length() < 15 ? 1 : 0,
                o.getEmail() == null || o.getEmail().isBlank() ? 1 : 0,
                hour < 6 ? 1 : 0,
                maxQty >= 10 ? 1 : 0
        };
    }


    // =========================================================
    // REGRESSION LOGISTIQUE
    // =========================================================

    private static double sigmoid(double z) {
        return 1.0 / (1.0 + Math.exp(-z));
    }

    /** Retourne [biais, w1..w8]. */
    private static double[] train(List<double[]> X, List<Integer> y) {

        int d = X.get(0).length;
        double[] w = new double[d + 1];
        double lr = 0.3, lambda = 0.01;

        for (int epoch = 0; epoch < 800; epoch++) {

            double[] grad = new double[d + 1];

            for (int i = 0; i < X.size(); i++) {
                double[] x = X.get(i);
                double z = w[0];
                for (int j = 0; j < d; j++) z += w[j + 1] * x[j];
                double err = sigmoid(z) - y.get(i);
                grad[0] += err;
                for (int j = 0; j < d; j++) grad[j + 1] += err * x[j];
            }

            for (int j = 0; j <= d; j++) {
                double reg = j == 0 ? 0 : lambda * w[j];
                w[j] -= lr * (grad[j] / X.size() + reg);
            }
        }

        return w;
    }


    // =========================================================
    // SCORES POUR LES COMMANDES ACTIVES
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> scoreActiveOrders() {

        List<Order> all = data.allOrders();   // triées par date

        double avgBasket = all.stream()
                .filter(o -> !"ANNULEE".equals(AiDataLoader.status(o)))
                .mapToDouble(AiDataLoader::total)
                .average().orElse(0);

        // historique par client, dans l'ordre chronologique
        Map<String, List<Order>> byCustomer = new HashMap<>();

        List<double[]> X = new ArrayList<>();
        List<Integer> Y = new ArrayList<>();

        Map<Long, double[]> activeFeatures = new LinkedHashMap<>();

        Map<String, Integer> pendingCount = new HashMap<>();
        for (Order o : all) {
            if ("EN_ATTENTE".equals(AiDataLoader.status(o))) {
                pendingCount.merge(AiDataLoader.customerKey(o), 1, Integer::sum);
            }
        }

        for (Order o : all) {

            String key = AiDataLoader.customerKey(o);
            List<Order> previous = byCustomer.getOrDefault(key, List.of());
            String status = AiDataLoader.status(o);

            boolean active = !"LIVREE".equals(status) && !"ANNULEE".equals(status);

            int pendingOthers = pendingCount.getOrDefault(key, 0)
                    - ("EN_ATTENTE".equals(status) ? 1 : 0);

            double[] x = features(o, previous, avgBasket, active ? pendingOthers : 0);

            if (active) {
                activeFeatures.put(o.getId(), x);
            } else {
                X.add(x);
                Y.add("ANNULEE".equals(status) ? 1 : 0);
            }

            byCustomer.computeIfAbsent(key, k -> new ArrayList<>()).add(o);
        }

        long positives = Y.stream().filter(v -> v == 1).count();
        boolean useModel = X.size() >= MIN_TRAINING && positives > 0 && positives < X.size();

        double[] w = useModel ? train(X, Y) : null;

        Map<String, Object> scores = new LinkedHashMap<>();

        for (Map.Entry<Long, double[]> e : activeFeatures.entrySet()) {

            double[] x = e.getValue();
            double score;
            double[] contributions = new double[x.length];

            if (useModel) {
                double z = w[0];
                for (int j = 0; j < x.length; j++) {
                    contributions[j] = w[j + 1] * x[j];
                    z += contributions[j];
                }
                score = sigmoid(z) * 100;
            } else {
                score = 0;
                for (int j = 0; j < x.length; j++) {
                    contributions[j] = RULE_WEIGHTS[j] * x[j];
                    score += contributions[j];
                }
                score = Math.min(100, score);
            }

            // raisons = variables qui augmentent le plus le risque
            List<Integer> idx = new ArrayList<>();
            for (int j = 0; j < x.length; j++) {
                // le montant n'est une raison que s'il dépasse 1.5x le panier moyen
                boolean meaningful = j != 2 || x[2] > 0.3;
                if (contributions[j] > 0.0001 && meaningful) idx.add(j);
            }
            idx.sort((a, b) -> Double.compare(contributions[b], contributions[a]));

            List<String> reasons = new ArrayList<>();
            for (int j : idx.subList(0, Math.min(3, idx.size()))) reasons.add(FEATURE_LABELS[j]);

            Map<String, Object> r = new LinkedHashMap<>();
            r.put("score", (int) Math.round(score));
            r.put("level", score >= 60 ? "ELEVE" : score >= 30 ? "MOYEN" : "FAIBLE");
            r.put("reasons", reasons);
            scores.put(String.valueOf(e.getKey()), r);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("method", useModel ? "Régression logistique" : "Règles expertes");
        result.put("trainingSize", X.size());
        result.put("cancellationRate", X.isEmpty() ? 0 : AiDataLoader.round(positives / (double) X.size(), 3));

        if (useModel) {
            List<Map<String, Object>> weights = new ArrayList<>();
            for (int j = 0; j < FEATURE_LABELS.length; j++) {
                Map<String, Object> f = new LinkedHashMap<>();
                f.put("feature", FEATURE_LABELS[j]);
                f.put("weight", AiDataLoader.round(w[j + 1], 3));
                weights.add(f);
            }
            result.put("weights", weights);
        }

        result.put("scores", scores);

        return result;
    }
}
