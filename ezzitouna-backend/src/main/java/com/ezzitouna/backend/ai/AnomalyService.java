package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Détection d'anomalies sur les commandes (fraude, erreurs, abus).
 *
 * Méthode non supervisée et robuste aux valeurs extrêmes :
 *  - z-score robuste (médiane / MAD) sur log(montant) et sur la quantité max d'une ligne ;
 *  - signaux métier : rafale de commandes d'un même téléphone en 24 h,
 *    même adresse avec plusieurs téléphones, commande la nuit (0 h - 5 h),
 *    nouveau client avec un montant très élevé, client déjà annulé plusieurs fois.
 * Score 0-100 = somme pondérée des signaux, bornée.
 */
@Service
public class AnomalyService {

    static final double Z_LIMIT = 3.5; // seuil classique pour le z-score robuste

    private final AiDataLoader data;

    public AnomalyService(AiDataLoader data) {
        this.data = data;
    }

    static double median(List<Double> v) {
        if (v.isEmpty()) return 0;
        List<Double> s = new ArrayList<>(v);
        Collections.sort(s);
        int n = s.size();
        return n % 2 == 1 ? s.get(n / 2) : (s.get(n / 2 - 1) + s.get(n / 2)) / 2;
    }

    /** z-score robuste : 0,6745 × (x - médiane) / MAD */
    static double robustZ(double x, double med, double mad) {
        if (mad <= 1e-9) return 0;
        return 0.6745 * (x - med) / mad;
    }

    public Map<String, Object> detect(int days) {

        List<Order> all = data.allOrders();
        LocalDateTime from = LocalDateTime.now().minusDays(Math.max(1, days));

        // Statistiques de référence sur tout l'historique
        List<Double> logTotals = new ArrayList<>();
        List<Double> maxQty = new ArrayList<>();
        for (Order o : all) {
            logTotals.add(Math.log1p(AiDataLoader.total(o)));
            maxQty.add((double) o.getItems().stream().mapToInt(AiDataLoader::quantity).max().orElse(0));
        }
        double medT = median(logTotals), medQ = median(maxQty);
        List<Double> devT = new ArrayList<>(), devQ = new ArrayList<>();
        for (double v : logTotals) devT.add(Math.abs(v - medT));
        for (double v : maxQty) devQ.add(Math.abs(v - medQ));
        double madT = median(devT), madQ = median(devQ);

        // Historique par client et par adresse
        Map<String, List<Order>> byCustomer = new HashMap<>();
        Map<String, Set<String>> phonesByAddress = new HashMap<>();
        for (Order o : all) {
            byCustomer.computeIfAbsent(AiDataLoader.customerKey(o), k -> new ArrayList<>()).add(o);
            String addr = TextUtils.normalize(o.getAdresseLivraison()) + "|" + TextUtils.normalize(o.getVille());
            if (addr.length() > 6) phonesByAddress.computeIfAbsent(addr, k -> new HashSet<>()).add(AiDataLoader.customerKey(o));
        }

        List<Map<String, Object>> flagged = new ArrayList<>();

        for (Order o : all) {
            if (o.getDateCommande().isBefore(from)) continue;

            List<String> reasons = new ArrayList<>();
            double score = 0;

            double zT = robustZ(Math.log1p(AiDataLoader.total(o)), medT, madT);
            if (zT > Z_LIMIT) {
                score += Math.min(40, 10 * zT);
                reasons.add("Montant inhabituel (z = " + AiDataLoader.round(zT, 1) + ")");
            }

            int q = o.getItems().stream().mapToInt(AiDataLoader::quantity).max().orElse(0);
            double zQ = robustZ(q, medQ, madQ);
            if (zQ > Z_LIMIT && q >= 5) {
                score += Math.min(30, 8 * zQ);
                reasons.add("Quantité inhabituelle (" + q + " d'un même produit)");
            }

            List<Order> mine = byCustomer.getOrDefault(AiDataLoader.customerKey(o), List.of());
            long burst = mine.stream().filter(x -> Math.abs(Duration.between(x.getDateCommande(), o.getDateCommande()).toHours()) < 24).count();
            if (burst >= 3) {
                score += 15 + 5 * Math.min(4, burst - 3);
                reasons.add(burst + " commandes du même téléphone en 24 h");
            }

            long cancelled = mine.stream().filter(x -> "ANNULEE".equals(AiDataLoader.status(x)) && x != o).count();
            if (cancelled >= 2) {
                score += 15;
                reasons.add(cancelled + " commandes déjà annulées par ce client");
            }

            boolean firstOrder = mine.stream().noneMatch(x -> x.getDateCommande().isBefore(o.getDateCommande()));
            if (firstOrder && zT > 2) {
                score += 10;
                reasons.add("Nouveau client avec un gros montant");
            }

            String addr = TextUtils.normalize(o.getAdresseLivraison()) + "|" + TextUtils.normalize(o.getVille());
            int phones = phonesByAddress.getOrDefault(addr, Set.of()).size();
            if (phones >= 3) {
                score += 15;
                reasons.add(phones + " téléphones différents pour la même adresse");
            }

            int hour = o.getDateCommande().getHour();
            if (hour < 5) {
                score += 5;
                reasons.add("Commande passée la nuit (" + hour + " h)");
            }

            if (reasons.isEmpty() || score < 20) continue;

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", o.getId());
            m.put("reference", o.getReference());
            m.put("client", (o.getPrenom() == null ? "" : o.getPrenom()) + " " + (o.getNom() == null ? "" : o.getNom()));
            m.put("telephone", o.getTelephone());
            m.put("ville", o.getVille());
            m.put("total", AiDataLoader.total(o));
            m.put("status", AiDataLoader.status(o));
            m.put("dateCommande", o.getDateCommande());
            m.put("score", (int) Math.min(100, Math.round(score)));
            m.put("level", score >= 60 ? "ELEVE" : score >= 35 ? "MOYEN" : "FAIBLE");
            m.put("reasons", reasons);
            flagged.add(m);
        }

        flagged.sort((a, b) -> Integer.compare((int) b.get("score"), (int) a.get("score")));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("anomalies", flagged);
        res.put("analysed", all.stream().filter(o -> !o.getDateCommande().isBefore(from)).count());
        res.put("days", days);
        res.put("reference", Map.of(
                "medianTotal", AiDataLoader.round(Math.expm1(medT), 3),
                "medianMaxQuantity", medQ));
        res.put("model", "z-score robuste (médiane/MAD, seuil " + Z_LIMIT + ") + règles métier");
        return res;
    }
}
