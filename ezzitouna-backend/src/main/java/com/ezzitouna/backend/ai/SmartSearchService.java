package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Recherche intelligente du catalogue.
 *
 * Score d'un produit = somme, pour chaque mot de la requête, du meilleur
 * appariement avec les mots du produit :
 *   - mot identique        : 1.0
 *   - début de mot (préfixe) : 0.8  (autocomplétion)
 *   - faute de frappe        : 0.7 (Levenshtein ≤ 1 ou 2)
 *   - trigrammes proches     : 0.5 × similarité
 * pondéré par l'IDF du mot (un mot rare compte plus) et par le champ
 * (nom ×3, catégorie ×2, référence ×2, description ×1).
 * Les synonymes français / darija / anglais sont traduits avant (zit -> huile).
 */
@Service
public class SmartSearchService {

    private final ProductRepository products;

    public SmartSearchService(ProductRepository products) {
        this.products = products;
    }

    record Doc(Product p, Map<String, Double> weights) {}

    private List<Doc> index(List<Product> all) {
        List<Doc> docs = new ArrayList<>();
        for (Product p : all) {
            Map<String, Double> w = new HashMap<>();
            add(w, p.getName(), 3);
            add(w, p.getCategory() != null ? p.getCategory().getName() : null, 2);
            add(w, p.getReference(), 2);
            add(w, p.getDescription(), 1);
            docs.add(new Doc(p, w));
        }
        return docs;
    }

    private static void add(Map<String, Double> w, String text, double weight) {
        if (text == null) return;
        for (String t : TextUtils.tokens(text)) w.merge(t, weight, Math::max);
    }

    /** Recherche classée. */
    public Map<String, Object> search(String query, int limit) {

        List<Product> all = products.findAll();
        List<Doc> docs = index(all);
        List<String> q = TextUtils.tokens(query);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("query", query);
        res.put("terms", q);

        if (q.isEmpty()) {
            res.put("results", List.of());
            return res;
        }

        // IDF : un mot présent dans peu de produits est plus discriminant
        Map<String, Integer> df = new HashMap<>();
        for (Doc d : docs) for (String t : d.weights().keySet()) df.merge(t, 1, Integer::sum);
        int n = Math.max(1, docs.size());

        List<Map<String, Object>> scored = new ArrayList<>();
        Set<String> corrected = new LinkedHashSet<>();

        for (Doc d : docs) {
            double score = 0;
            int matchedTerms = 0;
            List<String> why = new ArrayList<>();

            for (String term : q) {
                double best = 0;
                String bestWord = null;
                for (Map.Entry<String, Double> e : d.weights().entrySet()) {
                    String w = e.getKey();
                    double m;
                    if (w.equals(term)) m = 1.0;
                    else if (term.length() >= 2 && w.startsWith(term)) m = 0.8;
                    else if (TextUtils.levenshtein(term, w, TextUtils.allowedTypos(term)) <= TextUtils.allowedTypos(term)) m = 0.7;
                    else {
                        double sim = TextUtils.trigramSimilarity(term, w);
                        m = sim >= 0.45 ? 0.5 * sim : 0;
                    }
                    if (m == 0) continue;
                    double idf = Math.log(1.0 + (double) n / df.getOrDefault(w, 1));
                    double v = m * e.getValue() * idf;
                    if (v > best) {
                        best = v;
                        bestWord = w;
                    }
                }
                if (best > 0) {
                    score += best;
                    matchedTerms++;
                    if (!bestWord.equals(term) && !bestWord.startsWith(term)) corrected.add(bestWord);
                    why.add(bestWord);
                }
            }

            if (matchedTerms == 0) continue;

            // Tous les mots trouvés : bonus ; produit disponible : léger bonus
            score *= (double) matchedTerms / q.size();
            Product p = d.p();
            boolean inStock = p.getQuantity() != null && p.getQuantity() > 0 && !Boolean.FALSE.equals(p.getAvailable());
            if (inStock) score *= 1.1;
            // Le premier mot du nom correspond (ex : "savon" -> "Savon à l'huile d'olive")
            List<String> nameTokens = TextUtils.tokens(p.getName());
            if (!nameTokens.isEmpty() && why.contains(nameTokens.get(0))) score *= 1.25;

            Map<String, Object> m = card(p);
            m.put("score", AiDataLoader.round(score, 3));
            m.put("matched", why);
            scored.add(m);
        }

        scored.sort((a, b) -> Double.compare((double) b.get("score"), (double) a.get("score")));

        // On garde les résultats proches du meilleur
        if (!scored.isEmpty()) {
            double top = (double) scored.get(0).get("score");
            scored.removeIf(m -> (double) m.get("score") < top * 0.25);
        }

        res.put("results", scored.subList(0, Math.min(Math.max(1, limit), scored.size())));
        res.put("didYouMean", corrected.isEmpty() ? null : String.join(" ", corrected));
        return res;
    }

    /** Ce qu'il faut afficher d'un produit (carte). */
    static Map<String, Object> card(Product p) {
        Map<String, Object> m = new LinkedHashMap<>();
        LocalDateTime now = LocalDateTime.now();
        m.put("id", p.getId());
        m.put("name", p.getName());
        m.put("image", p.getImage());
        m.put("category", p.getCategory() != null ? p.getCategory().getName() : null);
        m.put("price", p.getPrice());
        m.put("effectivePrice", PriceUtils.effectivePrice(p, now));
        m.put("promotion", PriceUtils.isPromotionActive(p, now));
        m.put("quantity", p.getQuantity());
        m.put("inStock", p.getQuantity() != null && p.getQuantity() > 0 && !Boolean.FALSE.equals(p.getAvailable()));
        return m;
    }
}
