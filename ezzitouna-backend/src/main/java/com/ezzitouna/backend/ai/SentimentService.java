package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Review;
import com.ezzitouna.backend.repository.ReviewRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;

/**
 * Analyse de sentiment des avis clients (NLP).
 *
 * Méthode lexicale (français + darija tunisienne en lettres latines) :
 *  1. normalisation : minuscules, sans accents, ponctuation retirée ;
 *  2. chaque mot positif = +1, négatif = -1, intensificateur x1.5 ;
 *  3. négation ("pas", "mouch", "mich"...) : inverse le premier mot
 *     d'opinion dans les 3 mots suivants ;
 *  4. score texte = somme / sqrt(nombre de mots d'opinion + 1), dans [-1, 1] ;
 *  5. score final = 0.6 x texte + 0.4 x note (étoiles ramenées à [-1, 1]).
 *
 * Extraction de mots-clés : fréquence des mots hors mots vides.
 */
@Service
public class SentimentService {

    private static final Set<String> POSITIVE = Set.of(
            "bon", "bonne", "bien", "excellent", "excellente", "parfait", "parfaite", "super",
            "top", "genial", "magnifique", "satisfait", "satisfaite", "rapide", "qualite",
            "recommande", "recommander", "merci", "bravo", "agreable", "beau", "belle", "frais",
            "delicieux", "delicieuse", "content", "contente", "impeccable", "pro", "professionnel",
            "conforme", "efficace", "adore", "aime", "fiable", "sympa", "nickel", "meilleur",
            "meilleure", "pratique", "solide", "original", "authentique", "naturel", "naturelle",
            // darija
            "behi", "bahi", "behya", "mezyen", "mezyena", "mezian", "3ajbni", "3ajebni",
            "yaatik", "ya3tik", "saha", "sa7a", "barcha", "mrigel", "tayara", "hayel", "heyel",
            "good", "great", "nice", "perfect", "love"
    );

    private static final Set<String> NEGATIVE = Set.of(
            "mauvais", "mauvaise", "nul", "nulle", "decu", "decue", "deception", "retard",
            "lent", "lente", "casse", "cassee", "abime", "abimee", "defectueux", "probleme",
            "cher", "chere", "arnaque", "horrible", "pire", "jamais", "rembourser", "remboursement",
            "faux", "fausse", "sale", "mediocre", "insatisfait", "insatisfaite", "eviter",
            "perime", "perimee", "manque", "manquant", "erreur", "triste", "regrette", "annule",
            // darija
            "khayeb", "5ayeb", "khayba", "5ayba", "msatek", "ma3jebnich", "zeyed",
            "bad", "worst", "broken", "late"
    );

    private static final Set<String> NEGATIONS = Set.of(
            "pas", "ne", "n", "plus", "aucun", "aucune", "sans", "ni", "mouch", "mich", "moch", "not", "no"
    );

    private static final Set<String> INTENSIFIERS = Set.of(
            "tres", "trop", "vraiment", "tellement", "extremement", "barcha", "tout", "super", "very"
    );

    private static final Set<String> STOPWORDS = Set.of(
            "le", "la", "les", "un", "une", "des", "de", "du", "et", "a", "au", "aux", "en",
            "est", "c", "ce", "cet", "cette", "je", "j", "il", "elle", "on", "nous", "vous",
            "ils", "mon", "ma", "mes", "son", "sa", "ses", "pour", "par", "avec", "dans", "sur",
            "que", "qui", "tres", "trop", "pas", "ne", "plus", "tout", "mais", "ou", "donc",
            "produit", "l", "d", "qu", "y", "ai", "suis", "etait", "ete", "avoir", "etre",
            "fait", "bien", "the", "and", "is", "it"
    );

    private final ReviewRepository reviewRepository;

    public SentimentService(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }


    // =========================================================
    // ANALYSE D'UN TEXTE
    // =========================================================

    static String normalize(String text) {

        String t = Normalizer.normalize(text == null ? "" : text.toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");

        return t.replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
    }

    /** Score lexical dans [-1, 1]. */
    static double textScore(String text) {

        String[] words = normalize(text).split(" ");

        double sum = 0;
        int opinions = 0;
        int negateLeft = 0;
        double boost = 1;

        for (String w : words) {

            if (w.isEmpty()) continue;

            if (NEGATIONS.contains(w)) {
                negateLeft = 3;
                continue;
            }

            if (INTENSIFIERS.contains(w) && !POSITIVE.contains(w)) {
                boost = 1.5;
                continue;
            }

            int polarity = POSITIVE.contains(w) ? 1 : NEGATIVE.contains(w) ? -1 : 0;

            if (polarity != 0) {
                // la négation ne porte que sur le premier mot d'opinion qui suit
                if (negateLeft > 0) {
                    polarity = -polarity;
                    negateLeft = 0;
                }
                sum += polarity * boost;
                opinions++;
                boost = 1;
                continue;
            }

            if (negateLeft > 0) negateLeft--;
        }

        if (opinions == 0) return 0;

        return Math.max(-1, Math.min(1, sum / Math.sqrt(opinions + 1)));
    }

    public static double reviewScore(Review r) {

        double rating = r.getRating() == null ? 3 : r.getRating();

        return 0.6 * textScore(r.getComment()) + 0.4 * ((rating - 3) / 2.0);
    }

    public static String label(double score) {

        return score > 0.15 ? "POSITIF" : score < -0.15 ? "NEGATIF" : "NEUTRE";
    }


    // =========================================================
    // RESUME D'UNE LISTE D'AVIS
    // =========================================================

    private static Map<String, Object> summarize(List<Review> reviews) {

        int pos = 0, neu = 0, neg = 0;
        double ratingSum = 0, scoreSum = 0;
        Map<String, Integer> posWords = new HashMap<>();
        Map<String, Integer> negWords = new HashMap<>();

        for (Review r : reviews) {

            double s = reviewScore(r);
            scoreSum += s;
            ratingSum += r.getRating() == null ? 0 : r.getRating();

            String l = label(s);
            if ("POSITIF".equals(l)) pos++;
            else if ("NEGATIF".equals(l)) neg++;
            else neu++;

            Map<String, Integer> target = s >= 0 ? posWords : negWords;

            for (String w : new HashSet<>(Arrays.asList(normalize(r.getComment()).split(" ")))) {
                if (w.length() > 2 && !STOPWORDS.contains(w)) {
                    target.merge(w, 1, Integer::sum);
                }
            }
        }

        int n = reviews.size();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("count", n);
        m.put("averageRating", n == 0 ? 0 : AiDataLoader.round(ratingSum / n, 2));
        m.put("sentimentScore", n == 0 ? 0 : AiDataLoader.round(scoreSum / n, 3));
        m.put("positive", n == 0 ? 0 : AiDataLoader.round(pos / (double) n, 3));
        m.put("neutral", n == 0 ? 0 : AiDataLoader.round(neu / (double) n, 3));
        m.put("negative", n == 0 ? 0 : AiDataLoader.round(neg / (double) n, 3));
        m.put("positiveKeywords", top(posWords, 6));
        m.put("negativeKeywords", top(negWords, 6));

        return m;
    }

    private static List<String> top(Map<String, Integer> counts, int k) {

        List<Map.Entry<String, Integer>> list = new ArrayList<>(counts.entrySet());
        list.sort((a, b) -> b.getValue() - a.getValue());

        List<String> result = new ArrayList<>();
        for (Map.Entry<String, Integer> e : list) {
            if (result.size() >= k) break;
            result.add(e.getKey());
        }
        return result;
    }


    // =========================================================
    // PUBLIC : résumé pour une fiche produit
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> forProduct(Long productId) {

        return summarize(reviewRepository.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(productId));
    }


    // =========================================================
    // ADMIN : vue globale
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> overview() {

        List<Review> all = reviewRepository.findAll();

        Map<Long, List<Review>> byProduct = new LinkedHashMap<>();
        Map<Long, String> names = new HashMap<>();

        for (Review r : all) {
            if (r.getProduct() == null) continue;
            Long id = r.getProduct().getId();
            byProduct.computeIfAbsent(id, k -> new ArrayList<>()).add(r);
            names.put(id, r.getProduct().getName());
        }

        List<Map<String, Object>> products = new ArrayList<>();

        for (Map.Entry<Long, List<Review>> e : byProduct.entrySet()) {
            Map<String, Object> s = summarize(e.getValue());
            s.put("productId", e.getKey());
            s.put("productName", names.get(e.getKey()));
            products.add(s);
        }

        products.sort((a, b) -> Double.compare((Double) a.get("sentimentScore"), (Double) b.get("sentimentScore")));

        // derniers avis négatifs à traiter
        List<Map<String, Object>> negatives = new ArrayList<>();
        List<Review> sorted = new ArrayList<>(all);
        sorted.sort((a, b) -> {
            if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });

        for (Review r : sorted) {

            if (negatives.size() >= 10) break;

            double s = reviewScore(r);

            if ("NEGATIF".equals(label(s))) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r.getId());
                m.put("clientName", r.getClientName());
                m.put("comment", r.getComment());
                m.put("rating", r.getRating());
                m.put("score", AiDataLoader.round(s, 3));
                m.put("productName", r.getProduct() == null ? null : r.getProduct().getName());
                m.put("createdAt", r.getCreatedAt());
                negatives.add(m);
            }
        }

        Map<String, Object> result = summarize(all);
        result.put("products", products);
        result.put("recentNegative", negatives);
        result.put("model", "Analyse lexicale FR + darija avec gestion de la négation");

        return result;
    }
}
