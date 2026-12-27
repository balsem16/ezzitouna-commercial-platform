package com.ezzitouna.backend.ai;

import java.text.Normalizer;
import java.util.*;

/**
 * Outils NLP légers (sans bibliothèque externe) pour le français,
 * la darija tunisienne écrite en lettres latines et un peu d'anglais.
 */
public final class TextUtils {

    private TextUtils() {}

    /** Mots vides : ignorés dans la recherche et le chatbot. */
    static final Set<String> STOP = Set.of(
            "le", "la", "les", "un", "une", "des", "du", "de", "d", "l", "au", "aux", "et", "ou", "a", "en",
            "pour", "par", "sur", "avec", "dans", "ce", "cet", "cette", "ces", "mon", "ma", "mes", "ton", "ta",
            "vos", "votre", "nos", "notre", "je", "tu", "il", "elle", "on", "nous", "vous", "ils", "est", "sont",
            "suis", "ai", "as", "avez", "y", "que", "qui", "quoi", "the", "of", "and", "s", "c", "j", "n", "me",
            "moi", "se", "sa", "son", "ne", "pas", "plus", "tres", "svp", "stp", "merci", "bonjour",
            // darija
            "fi", "fil", "w", "wel", "elli", "ili", "ana", "enti", "inti", "houwa", "hiya", "3al", "ala", "mta3",
            "mte3", "mtaa", "bech", "bich", "ken", "chnou", "chnowa", "chnouwa", "mel", "men", "taa", "lel", "li"
    );

    /**
     * Synonymes / traductions vers le mot du catalogue.
     * Ex : "zit" (darija) -> "huile", "zitoun" -> "olive", "oil" -> "huile".
     */
    static final Map<String, String> SYNONYMS = Map.ofEntries(
            Map.entry("zit", "huile"), Map.entry("zeit", "huile"), Map.entry("zitt", "huile"), Map.entry("oil", "huile"),
            Map.entry("zitoun", "olive"), Map.entry("zitouna", "olive"), Map.entry("zaytoun", "olive"), Map.entry("olives", "olive"),
            Map.entry("saboun", "savon"), Map.entry("sabon", "savon"), Map.entry("soap", "savon"),
            Map.entry("hrissa", "harissa"), Map.entry("harisa", "harissa"),
            Map.entry("dbech", "equipement"), Map.entry("maken", "machine"), Map.entry("makina", "machine"),
            Map.entry("lampa", "lampe"), Map.entry("dhaw", "lampe"), Map.entry("lamp", "lampe"),
            Map.entry("ma3joun", "pate"), Map.entry("tapenade", "tapenade"),
            Map.entry("9adra", "pot"), Map.entry("qadra", "pot"), Map.entry("jar", "pot"),
            Map.entry("chwaya", "petit"), Map.entry("kbir", "grand"), Map.entry("big", "grand"), Map.entry("small", "petit"),
            Map.entry("litre", "l"), Map.entry("litres", "l"), Map.entry("liter", "l")
    );

    /** Minuscules, sans accents ni ponctuation (garde les chiffres de la darija : 3, 7, 9). */
    public static String normalize(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace("œ", "oe").replace("æ", "ae")
                .replace("'", " ").replace("’", " ");
        return n.replaceAll("[^a-z0-9\\u0600-\\u06FF ]+", " ").replaceAll("\\s+", " ").trim();
    }

    /** Racinisation très simple (pluriels français). */
    static String stem(String w) {
        if (w.length() > 4 && (w.endsWith("es") || w.endsWith("ux"))) return w.substring(0, w.length() - 2);
        if (w.length() > 3 && (w.endsWith("s") || w.endsWith("x"))) return w.substring(0, w.length() - 1);
        return w;
    }

    /** Mots utiles : normalisés, sans mots vides, synonymes appliqués, racinisés. */
    public static List<String> tokens(String s) {
        List<String> out = new ArrayList<>();
        for (String w : normalize(s).split(" ")) {
            if (w.isEmpty() || STOP.contains(w)) continue;
            String t = SYNONYMS.getOrDefault(w, w);
            out.add(stem(t));
        }
        return out;
    }

    /** Distance d'édition (Levenshtein), arrêtée tôt au-delà de max. */
    public static int levenshtein(String a, String b, int max) {
        if (Math.abs(a.length() - b.length()) > max) return max + 1;
        int[] prev = new int[b.length() + 1], cur = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) prev[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            cur[0] = i;
            int best = cur[0];
            for (int j = 1; j <= b.length(); j++) {
                int c = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                cur[j] = Math.min(Math.min(cur[j - 1] + 1, prev[j] + 1), prev[j - 1] + c);
                best = Math.min(best, cur[j]);
            }
            if (best > max) return max + 1;
            int[] t = prev; prev = cur; cur = t;
        }
        return prev[b.length()];
    }

    /** Fautes tolérées selon la longueur du mot. */
    public static int allowedTypos(String w) {
        return w.length() <= 3 ? 0 : w.length() <= 6 ? 1 : 2;
    }

    /** Similarité de trigrammes (Jaccard), robuste aux fautes de frappe. */
    public static double trigramSimilarity(String a, String b) {
        Set<String> ta = trigrams(a), tb = trigrams(b);
        if (ta.isEmpty() || tb.isEmpty()) return 0;
        int inter = 0;
        for (String t : ta) if (tb.contains(t)) inter++;
        return (double) inter / (ta.size() + tb.size() - inter);
    }

    static Set<String> trigrams(String s) {
        String p = "  " + s + " ";
        Set<String> out = new HashSet<>();
        for (int i = 0; i + 3 <= p.length(); i++) out.add(p.substring(i, i + 3));
        return out;
    }

    /** Le texte ressemble-t-il à de la darija ? (pour répondre dans la même langue) */
    static final Set<String> DARIJA = Set.of(
            "chnowa", "chnouwa", "chnou", "kifech", "kifeh", "9addech", "qaddech", "9adech", "bgaddech", "famma", "fama",
            "nheb", "n7eb", "t7eb", "theb", "3andkom", "andkom", "3andek", "barcha", "behi", "mouch", "mich", "ena",
            "inti", "enti", "taw", "wa9tech", "wakteh", "tewsel", "yousel", "tjibouh", "nejem", "najjem", "n9ader",
            "yezzi", "sa7a", "aslema", "asslema", "salam", "chniya", "chniyya", "wini", "win", "lezem", "commandit",
            "3malt", "nab3ath", "mta3i", "mte3i", "brabi", "3aychek", "yaatik", "ya3tik", "rahou", "w9tech"
    );

    public static boolean looksDarija(String s) {
        String n = normalize(s);
        if (n.matches(".*\\b[a-z]*[379][a-z]+\\b.*")) return true; // 3, 7, 9 dans les mots
        for (String w : n.split(" ")) if (DARIJA.contains(w)) return true;
        return false;
    }
}
