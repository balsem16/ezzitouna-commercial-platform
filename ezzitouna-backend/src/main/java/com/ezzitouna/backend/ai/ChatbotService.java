package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.dto.OrderTrackingResponse;
import com.ezzitouna.backend.entity.Customization;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.service.CustomizationService;
import com.ezzitouna.backend.service.OrderService;
import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Assistant client (chatbot) en français et en darija tunisienne.
 *
 * 1. Classification d'intention : TF-IDF (mots + paires de mots) et
 *    k plus proches voisins (k = 3, cosinus) sur des phrases d'exemple.
 * 2. Extraction d'entités : référence de commande (EZ-261209-7KQ2M),
 *    téléphone (8 chiffres), produits (recherche intelligente).
 * 3. Réponse : texte dans la langue du client + produits / actions.
 * Les questions non comprises sont gardées pour améliorer les exemples
 * (boucle CRISP-DM : évaluation -> nouvelles données).
 */
@Service
public class ChatbotService {

    private static final Pattern REF = Pattern.compile("\\bEZ-?\\d{6}-?[A-Z0-9]{5}\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PHONE = Pattern.compile("(?<!\\d)(?:\\+?216)?\\s?([2-9]\\d(?:[\\s.]?\\d){6})(?!\\d)");
    private static final double MIN_CONFIDENCE = 0.18;

    /** Phrases d'exemple par intention (français + darija + un peu d'anglais). */
    static final Map<String, List<String>> TRAINING = new LinkedHashMap<>();

    static {
        TRAINING.put("GREETING", List.of("bonjour", "bonsoir", "salut", "aslema", "asslema", "salam alikom", "ahla", "hello",
                "bonjour ca va", "labes", "slm", "coucou", "hi",
                "bonjour madame", "bonjour monsieur", "salut tout le monde", "bonsoir ca va", "aslema labes", "ahla bik", "salam"));
        TRAINING.put("THANKS", List.of("merci", "merci beaucoup", "yaatik saha", "ya3tik sa7a", "3aychek", "barcha merci",
                "thanks", "parfait merci", "super merci", "behi merci",
                "merci pour votre aide", "merci bien", "yaatik saha barcha", "je vous remercie", "merci infiniment", "sa7a"));
        TRAINING.put("BYE", List.of("au revoir", "bye", "beslema", "bslama", "a bientot", "bonne journee", "bonne soiree",
                "bonne journee a vous", "a plus tard", "au revoir merci", "beslema w yaatik saha", "ciao", "a demain"));
        TRAINING.put("PRODUCT", List.of("vous avez de l huile d olive", "je cherche un savon", "fama zit zitoun", "3andkom harissa",
                "est ce que ce produit est disponible", "nheb nechri", "produit en stock", "disponible", "vous vendez",
                "je veux acheter", "est ce qu il reste", "famma men", "3andkom", "je voudrais", "ken famma", "produits",
                "quels produits vous avez", "catalogue", "chnouwa 3andkom",
                "vous avez du savon", "est ce disponible", "vous avez la harissa", "est ce que vous vendez", "je cherche", "3andkom savon", "famma harissa", "en stock"));
        TRAINING.put("PRICE", List.of("combien coute", "quel est le prix", "9adech soumou", "bgaddech", "prix de l huile",
                "c est combien", "soum", "9addech", "qaddech", "tarif", "how much", "prix", "le prix de", "combien",
                "quel prix", "a combien", "combien ca coute", "9adech", "bgaddech el", "prix de la harissa", "soumou 9adech", "le cout"));
        TRAINING.put("DELIVERY", List.of("vous livrez a sfax", "livraison combien de temps", "frais de livraison", "tewsel 9adech",
                "tjibouh l bizerte", "delai de livraison", "quand je recois", "vous livrez partout", "livraison gratuite",
                "9adech twsel", "ywasslou", "livraison", "vous livrez", "combien de jours", "tousel ghodwa",
                "vous livrez a tunis", "livraison a sousse", "combien coute la livraison", "en combien de temps je recois", "delai livraison", "frais de port", "9adech el livraison", "livraison vers gabes"));
        TRAINING.put("PAYMENT", List.of("comment payer", "paiement a la livraison", "carte bancaire", "nkhalles kifech",
                "cash", "paiement", "je paie quand", "virement", "payer en ligne", "kifech nkhalles",
                "je peux payer par carte", "moyens de paiement", "paiement en especes", "on paie a la livraison", "nkhalles cash", "khlas kifech", "faut il payer avant"));
        TRAINING.put("TRACK", List.of("ou est ma commande", "suivre ma commande", "wini commandiya", "commande mte3i win wselt",
                "statut de commande", "numero de commande", "ma commande", "suivi", "elle arrive quand ma commande",
                "commandit w ma wsletch", "win commande", "etat de ma commande", "j ai commande",
                "je n ai pas recu ma commande", "ma commande n est pas arrivee", "suivi de ma commande", "ou en est ma commande", "win wslet el commande", "commande mte3i ma wsletch", "suivre mon colis", "mon colis"));
        TRAINING.put("CANCEL", List.of("annuler ma commande", "je veux annuler", "nheb nbatel", "batel commande",
                "annulation", "annuler", "nbatel",
                "comment annuler ma commande", "je souhaite annuler la commande", "nheb nbatel el commande", "annuler la commande svp", "je ne veux plus la commande", "batalt", "est ce que je peux annuler"));
        TRAINING.put("PROMO", List.of("promotions", "offres", "reduction", "code promo", "soldes", "remise", "famma promo",
                "promo", "rakhsa", "moins cher", "offre speciale", "rabais",
                "vous avez des promotions", "il y a des soldes", "des reductions en ce moment", "famma rakhsa", "les offres du moment", "un code de reduction", "promo aujourd hui", "promotions en cours"));
        TRAINING.put("WHOLESALE", List.of("commande en gros", "prix pour professionnel", "grande quantite", "revendeur",
                "restaurant", "pour mon magasin", "bel jomla", "jomla", "quantite importante", "grossiste", "hotel",
                "je suis revendeur", "prix de gros", "acheter en grande quantite", "pour mon restaurant", "commande professionnelle", "3andi 7anout", "nechri bel jomla", "tarif professionnel"));
        TRAINING.put("CONTACT", List.of("parler a quelqu un", "numero de telephone", "contact", "appeler", "conseiller",
                "nheb nahki m3a 3abd", "votre numero", "email", "whatsapp", "joindre", "un humain", "service client",
                "comment vous contacter", "je veux parler a un conseiller", "donnez moi votre numero", "votre email svp", "je veux appeler le service client", "nheb nkallem wa7ed", "numero whatsapp", "nkallmek kifech"));
        TRAINING.put("LOCATION", List.of("ou etes vous", "adresse", "magasin", "horaires", "win blastkom", "win entouma",
                "localisation", "boutique physique", "ouvert", "heures d ouverture",
                "ou se trouve votre magasin", "quelle est votre adresse", "vous etes situes ou", "win el ma7al", "win jaw", "quelles sont vos horaires", "vous ouvrez a quelle heure", "blasetkom win"));
        TRAINING.put("HOW_ORDER", List.of("comment commander", "comment passer commande", "kifech ncommandi", "commander",
                "passer une commande", "kifech nechri", "je veux commander", "etapes pour commander", "faut il un compte",
                "comment acheter", "comment faire une commande", "je veux passer commande", "kifech na3mel commande", "faut il creer un compte", "comment ca marche", "etapes de commande"));
        TRAINING.put("RETURN", List.of("retour", "rembourser", "produit abime", "echange", "remboursement", "produit casse",
                "mouch mriguel", "je veux le rendre", "defectueux", "nbaddel",
                "je veux retourner un produit", "le produit est arrive casse", "produit endommage", "comment faire un retour", "je veux etre rembourse", "el produit mkasser", "nheb nraja3 el produit", "probleme avec le produit recu"));
    }

    private final SmartSearchService search;
    private final OrderService orderService;
    private final ProductRepository products;
    private final CustomizationService customization;

    // ---------- modèle ----------
    private final List<double[]> vectors = new ArrayList<>();
    private final List<String> labels = new ArrayList<>();
    private final Map<String, Integer> vocab = new HashMap<>();
    private double[] idf;

    // ---------- statistiques (pour l'admin) ----------
    private final Map<String, Integer> intentCounts = new ConcurrentHashMap<>();
    private final Deque<Map<String, Object>> unanswered = new ConcurrentLinkedDeque<>();
    private final Map<String, Deque<Long>> rate = new ConcurrentHashMap<>();

    public ChatbotService(SmartSearchService search, OrderService orderService,
                          ProductRepository products, CustomizationService customization) {
        this.search = search;
        this.orderService = orderService;
        this.products = products;
        this.customization = customization;
        train();
    }


    // =========================================================
    // MODÈLE : TF-IDF + kNN
    // =========================================================

    /** Mots + paires de mots (normalisés, synonymes appliqués). */
    static List<String> features(String text) {
        List<String> words = new ArrayList<>();
        for (String w : TextUtils.normalize(text).split(" ")) {
            if (w.isEmpty() || Set.of("le", "la", "les", "un", "une", "de", "des", "du", "l", "d").contains(w)) continue;
            words.add(TextUtils.stem(TextUtils.SYNONYMS.getOrDefault(w, w)));
        }
        List<String> f = new ArrayList<>(words);
        for (int i = 0; i + 1 < words.size(); i++) f.add(words.get(i) + "_" + words.get(i + 1));
        // Trigrammes de caractères : robustes aux fautes et aux variantes d'écriture (darija)
        for (String w : words) {
            if (w.length() < 4) continue;
            String p = "<" + w + ">";
            for (int i = 0; i + 3 <= p.length(); i++) f.add("#" + p.substring(i, i + 3));
        }
        return f;
    }

    private void train() {
        List<List<String>> docs = new ArrayList<>();
        TRAINING.forEach((intent, phrases) -> phrases.forEach(p -> {
            List<String> f = features(p);
            docs.add(f);
            labels.add(intent);
            f.forEach(t -> vocab.putIfAbsent(t, vocab.size()));
        }));
        int[] df = new int[vocab.size()];
        for (List<String> d : docs) new HashSet<>(d).forEach(t -> df[vocab.get(t)]++);
        idf = new double[vocab.size()];
        for (int i = 0; i < idf.length; i++) idf[i] = Math.log((1.0 + docs.size()) / (1.0 + df[i])) + 1;
        for (List<String> d : docs) vectors.add(vectorize(d));
    }

    private double[] vectorize(List<String> feats) {
        double[] v = new double[vocab.size()];
        for (String t : feats) {
            Integer i = vocab.get(t);
            if (i != null) v[i] += idf[i];
        }
        double norm = 0;
        for (double x : v) norm += x * x;
        norm = Math.sqrt(norm);
        if (norm > 0) for (int i = 0; i < v.length; i++) v[i] /= norm;
        return v;
    }

    /** Également utilisé par Typo-tolérance : on corrige les mots inconnus vers le vocabulaire. */
    private List<String> correct(List<String> feats) {
        List<String> out = new ArrayList<>();
        for (String f : feats) {
            if (vocab.containsKey(f) || f.contains("_") || f.startsWith("#")) {
                out.add(f);
                continue;
            }
            String best = null;
            int max = TextUtils.allowedTypos(f);
            for (String v : vocab.keySet()) {
                if (v.contains("_") || v.startsWith("#")) continue;
                if (TextUtils.levenshtein(f, v, max) <= max) {
                    best = v;
                    break;
                }
            }
            out.add(best != null ? best : f);
        }
        return out;
    }

    /** Intention + confiance (moyenne pondérée des 3 voisins les plus proches). */
    Map.Entry<String, Double> classify(String text) {
        List<String> feats = correct(features(text));
        // Aucun vrai mot connu (seulement des bouts de caractères) : on ne devine pas
        boolean knownWord = feats.stream().anyMatch(f -> !f.startsWith("#") && vocab.containsKey(f));
        if (!knownWord) return Map.entry("UNKNOWN", 0.0);
        double[] q = vectorize(feats);
        Integer[] idx = new Integer[vectors.size()];
        double[] sims = new double[vectors.size()];
        for (int i = 0; i < vectors.size(); i++) {
            double s = 0;
            double[] v = vectors.get(i);
            for (int j = 0; j < v.length; j++) s += v[j] * q[j];
            sims[i] = s;
            idx[i] = i;
        }
        Arrays.sort(idx, (a, b) -> Double.compare(sims[b], sims[a]));
        Map<String, Double> votes = new HashMap<>();
        double total = 0;
        for (int k = 0; k < Math.min(3, idx.length); k++) {
            votes.merge(labels.get(idx[k]), sims[idx[k]], Double::sum);
            total += sims[idx[k]];
        }
        String best = votes.entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey).orElse("UNKNOWN");
        // Confiance : similarité du meilleur voisin × part des votes
        double conf = sims[idx[0]] * (total > 0 ? votes.get(best) / total : 0);
        return Map.entry(best, conf);
    }


    // =========================================================
    // RÉPONSE
    // =========================================================

    public Map<String, Object> reply(String message, Map<String, Object> context, String ip) {

        checkRate(ip);

        String msg = message == null ? "" : message.trim();
        if (msg.length() > 500) msg = msg.substring(0, 500);

        boolean darija = TextUtils.looksDarija(msg);
        Map<String, Object> ctx = context == null ? new HashMap<>() : new HashMap<>(context);
        Map<String, Object> res = new LinkedHashMap<>();
        List<Map<String, Object>> cards = new ArrayList<>();
        List<String> suggestions = new ArrayList<>();

        if (msg.isEmpty()) {
            res.put("reply", darija ? "Ktebli sou2alek 🙂" : "Écrivez votre question 🙂");
            return res;
        }

        // ---------- entités ----------
        String ref = null;
        Matcher rm = REF.matcher(msg);
        if (rm.find()) ref = normalizeRef(rm.group());
        String phone = null;
        Matcher pm = PHONE.matcher(msg);
        if (pm.find()) phone = pm.group(1).replaceAll("\\D", "");

        // Suite d'une conversation de suivi (on attend le téléphone)
        if (ref == null && ctx.get("pendingRef") != null && phone != null) {
            ref = String.valueOf(ctx.get("pendingRef"));
        }

        var cls = classify(msg);
        String intent = cls.getKey();
        double confidence = cls.getValue();

        if (ref != null) {
            intent = "TRACK";
            confidence = Math.max(confidence, 0.9);
        }

        // Le message parle-t-il d'un produit précis ?
        Map<String, Object> found = search.search(msg, 3);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hits = (List<Map<String, Object>>) found.get("results");
        boolean productHit = !hits.isEmpty() && (double) hits.get(0).get("score") >= 1.0;

        if ((confidence < MIN_CONFIDENCE || "GREETING".equals(intent)) && productHit) {
            intent = "PRODUCT";
            confidence = Math.max(confidence, 0.5);
        }

        String text;
        Customization c = safeCustomization();
        String tel = c.getPhone() != null && c.getPhone().replaceAll("\\D", "").length() >= 8 ? c.getPhone() : "+216 98 193 223";
        double feeValue = safeFee();
        String fee = feeValue == 0 ? "0 DT (gratuite)" : String.format(Locale.FRANCE, "%.3f DT", feeValue).replace(",000", "");
        double threshold = safeThreshold();
        String freeFr = threshold > 0 ? String.format(Locale.FRANCE, " Livraison gratuite dès %.0f DT d'achat.", threshold) : "";
        String freeDa = threshold > 0 ? String.format(Locale.FRANCE, " Men %.0f DT w fou9, el livraison b blech.", threshold) : "";
        String delay = safeDelay();

        if (confidence < MIN_CONFIDENCE && !productHit) {
            intent = "UNKNOWN";
        }

        switch (intent) {
            case "GREETING" -> {
                text = darija
                        ? "Aslema 👋 ena l'assistant mta3 Ezzitouna. Nejem n3awnek tal9a produit, ta3ref el prix, el livraison wala tsuivi commande mte3ek."
                        : "Bonjour 👋 je suis l'assistant d'Ezzitouna. Je peux vous aider à trouver un produit, connaître un prix, la livraison ou suivre votre commande.";
                suggestions.addAll(darija ? List.of("Famma zit zitoun ?", "9adech tewsel el livraison ?", "Win commande mte3i ?")
                        : List.of("Avez-vous de l'huile d'olive ?", "Combien coûte la livraison ?", "Où est ma commande ?"));
            }
            case "THANKS" -> text = darija ? "Bla mziya 🙏 ken t7eb haja o5ra, ana hna." : "Avec plaisir 🙏 Je reste là si vous avez une autre question.";
            case "BYE" -> text = darija ? "Beslema, nharek zin 🌿" : "Au revoir et bonne journée 🌿";
            case "PRODUCT", "PRICE" -> {
                if (hits.isEmpty()) {
                    text = darija
                            ? "Ma l9itech el produit hetha fil catalogue. Jarreb b kelma o5ra, wala ab3athelna message w nchoufoulek."
                            : "Je n'ai pas trouvé ce produit dans le catalogue. Essayez un autre mot, ou écrivez-nous : nous vérifions pour vous.";
                    suggestions.add(darija ? "Chnouwa 3andkom ?" : "Quels produits avez-vous ?");
                    if ("PRODUCT".equals(intent) && TextUtils.tokens(msg).isEmpty()) {
                        cards.addAll(topProducts());
                        text = darija ? "Hethom chwaya men produits mte3na :" : "Voici quelques-uns de nos produits :";
                    }
                } else {
                    cards.addAll(hits);
                    Map<String, Object> top = hits.get(0);
                    String price = String.format(Locale.FRANCE, "%.3f DT", ((Number) top.get("effectivePrice")).doubleValue());
                    boolean stock = Boolean.TRUE.equals(top.get("inStock"));
                    if (darija) {
                        text = "« " + top.get("name") + " » b " + price + (Boolean.TRUE.equals(top.get("promotion")) ? " (promo 🎉)" : "")
                                + (stock ? ", w mawjoud fil stock ✅." : ", ama tawa mouch mawjoud fil stock ❌.");
                    } else {
                        text = "« " + top.get("name") + " » est à " + price + (Boolean.TRUE.equals(top.get("promotion")) ? " (en promotion 🎉)" : "")
                                + (stock ? " et il est disponible ✅." : ", mais il est en rupture de stock pour le moment ❌.");
                    }
                    if (hits.size() > 1) text += darija ? " Famma zeda :" : " Voir aussi :";
                    Object dym = found.get("didYouMean");
                    if (dym != null) res.put("didYouMean", dym);
                }
            }
            case "DELIVERY" -> text = darija
                    ? "Nwasslou l 24 wileya lkol b " + fee + "." + freeDa + " El commande tousel fi " + delay + " 7assb el blasa, w tkhalles cash ki testalem."
                    : "Nous livrons dans les 24 gouvernorats pour " + fee + "." + freeFr + " Comptez " + delay + " selon votre ville ; vous payez en espèces à la réception.";
            case "PAYMENT" -> text = darija
                    ? "El khlas cash ki testalem el commande (paiement à la livraison). Ma lezmekch carte bancaire."
                    : "Le paiement se fait en espèces à la livraison. Pas besoin de carte bancaire ni de compte.";
            case "TRACK" -> text = track(ref, phone, darija, ctx, suggestions, res);
            case "CANCEL" -> {
                text = darija
                        ? "Tnajjem tbatel el commande ken mazelet « en attente » : odkhol l page Suivi, 7ott el référence w el numéro, w enzel « Annuler »."
                        : "Vous pouvez annuler tant que la commande est « en attente » : ouvrez la page Suivi, saisissez la référence et le téléphone, puis « Annuler ».";
                res.put("action", Map.of("label", darija ? "Suivi / annulation" : "Suivre / annuler", "to", "/suivi-commande"));
            }
            case "PROMO" -> {
                List<Map<String, Object>> promos = promotions();
                if (promos.isEmpty()) {
                    text = darija ? "Tawa ma famma 7atta promo, ama tab3a el site : yjiw barcha offres." : "Pas de promotion en ce moment, mais revenez bientôt : nous en lançons régulièrement.";
                } else {
                    cards.addAll(promos);
                    text = darija ? "Hethom les promos mta3 tawa 🎉" : "Voici nos promotions du moment 🎉";
                    res.put("action", Map.of("label", darija ? "Les offres lkol" : "Toutes les offres", "to", "/nos-offres"));
                }
            }
            case "WHOLESALE" -> {
                text = darija
                        ? "Lel 9adrat el kbira (7wanet, restaurants…) 3andna prix spéciaux. Ab3athelna el produits, el 9adrat w el wileya, w nab3thoulek offre."
                        : "Pour les professionnels (magasins, restaurants…), nous proposons des prix adaptés aux quantités. Envoyez-nous les produits, les quantités et votre ville : nous vous faisons une offre.";
                res.put("action", Map.of("label", darija ? "Ab3ath demande" : "Demander une offre", "to", "/contact"));
            }
            case "CONTACT" -> {
                text = darija
                        ? "Tnajjem tkallemna 3al " + tel + " wala WhatsApp, wala tab3ath message men page Contact."
                        : "Vous pouvez nous appeler au " + tel + ", nous écrire sur WhatsApp ou utiliser le formulaire de contact.";
                res.put("action", Map.of("label", "Contact", "to", "/contact"));
            }
            case "LOCATION" -> {
                String addr = c.getAddress() != null ? c.getAddress() : "Bizerte, Tunisie";
                text = darija ? "Blastna : " + addr + ". El plan mawjoud louta fil site." : "Nous sommes à " + addr + ". Le plan est en bas de chaque page.";
            }
            case "HOW_ORDER" -> {
                text = darija
                        ? "Sahla : 1) zid el produits lel panier, 2) 7ott esmek, numéro w adresse (bla compte), 3) nkalmouk bich n2akdou, w tkhalles ki testalem."
                        : "C'est simple : 1) ajoutez les produits au panier, 2) indiquez nom, téléphone et adresse (sans créer de compte), 3) nous vous appelons pour confirmer, et vous payez à la réception.";
                res.put("action", Map.of("label", darija ? "Chouf el collection" : "Voir la collection", "to", "/collection"));
            }
            case "RETURN" -> {
                text = darija
                        ? "Ken el produit wsel mkasser wala fih mochkla, kallemna fi 48 se3a m3a taswira w nbadlouh wala nraj3oulek flousek."
                        : "Si un produit arrive abîmé ou défectueux, contactez-nous sous 48 h avec une photo : nous l'échangeons ou vous remboursons.";
                res.put("action", Map.of("label", "Contact", "to", "/contact"));
            }
            default -> {
                text = darija
                        ? "Ma fhemtekch mlih 🤔 Jarreb tektebha b tari9a o5ra, wala ab3athelna message w ywe9ef 3lik wa7ed men el équipe."
                        : "Je n'ai pas bien compris 🤔 Reformulez votre question, ou écrivez-nous : une personne de l'équipe vous répondra.";
                suggestions.addAll(darija ? List.of("Famma zit zitoun ?", "9adech el livraison ?", "Nheb nkallem 3abd")
                        : List.of("Avez-vous de l'huile d'olive ?", "Frais de livraison ?", "Parler à quelqu'un"));
                res.put("action", Map.of("label", "Contact", "to", "/contact"));
                remember(msg);
            }
        }

        intentCounts.merge(intent, 1, Integer::sum);

        res.put("reply", text);
        res.put("intent", intent);
        res.put("confidence", AiDataLoader.round(confidence, 2));
        res.put("language", darija ? "darija" : "fr");
        res.put("products", cards);
        res.put("suggestions", suggestions);
        res.put("context", ctx);
        return res;
    }

    private String track(String ref, String phone, boolean darija, Map<String, Object> ctx,
                         List<String> suggestions, Map<String, Object> res) {
        if (ref == null) {
            ctx.remove("pendingRef");
            res.put("action", Map.of("label", darija ? "Page Suivi" : "Page Suivi", "to", "/suivi-commande"));
            return darija
                    ? "Ab3athli référence el commande (ex : EZ-261209-7KQ2M) w numéro el téléphone elli commandit bih."
                    : "Envoyez-moi la référence de la commande (ex : EZ-261209-7KQ2M) et le téléphone utilisé pour commander.";
        }
        if (phone == null) {
            ctx.put("pendingRef", ref);
            return darija
                    ? "Behi 👍 tawa ab3athli numéro el téléphone elli commandit bih (lel sécurité)."
                    : "Merci 👍 Pour votre sécurité, envoyez-moi aussi le téléphone utilisé pour la commande.";
        }
        ctx.remove("pendingRef");
        try {
            OrderTrackingResponse o = orderService.track(ref, phone);
            String status = switch (String.valueOf(o.getStatus())) {
                case "EN_ATTENTE" -> darija ? "en attente de confirmation (bich nkalmouk)" : "en attente de confirmation (nous allons vous appeler)";
                case "EN_PREPARATION" -> darija ? "confirmée w 9a3da tet7adher 📦" : "confirmée et en préparation 📦";
                case "EXPEDIEE" -> darija ? "m3a el livreur, fi thni-ha lik 🛵" : "chez le livreur, en route vers vous 🛵";
                case "LIVREE" -> darija ? "wslet ✅" : "livrée ✅";
                case "ANNULEE" -> darija ? "annulée" : "annulée";
                default -> String.valueOf(o.getStatus());
            };
            res.put("action", Map.of("label", darija ? "Tafasil" : "Voir le détail", "to", "/suivi-commande?ref=" + o.getReference()));
            return (darija ? "Commande " : "La commande ") + o.getReference() + (darija ? " : " : " est ") + status
                    + String.format(Locale.FRANCE, darija ? ". Total : %.3f DT." : ". Total : %.3f DT.", o.getTotal());
        } catch (RuntimeException e) {
            suggestions.add(darija ? "Nheb nkallem 3abd" : "Parler à quelqu'un");
            return darija
                    ? "Ma l9itech commande b référence hethi w numéro hetha. Thabbet fihom (fil SMS/email mta3 el confirmation)."
                    : "Je ne trouve pas de commande avec cette référence et ce téléphone. Vérifiez-les (ils figurent sur votre confirmation).";
        }
    }

    static String normalizeRef(String raw) {
        String r = raw.toUpperCase().replace("-", "");
        // EZ + 6 chiffres + 5 caractères
        return "EZ-" + r.substring(2, 8) + "-" + r.substring(8);
    }

    private List<Map<String, Object>> promotions() {
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Product p : products.findAll()) {
            if (PriceUtils.isPromotionActive(p, now) && p.getQuantity() != null && p.getQuantity() > 0) {
                list.add(SmartSearchService.card(p));
                if (list.size() >= 3) break;
            }
        }
        return list;
    }

    private List<Map<String, Object>> topProducts() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Product p : products.findAll()) {
            if (p.getQuantity() != null && p.getQuantity() > 0) list.add(SmartSearchService.card(p));
            if (list.size() >= 3) break;
        }
        return list;
    }

    private double safeFee() {
        try { return customization.shippingFee(); } catch (RuntimeException e) { return 7.0; }
    }

    private double safeThreshold() {
        try { return customization.freeShippingThreshold(); } catch (RuntimeException e) { return 0; }
    }

    private String safeDelay() {
        try { return customization.deliveryDelay(); } catch (RuntimeException e) { return "24 à 72 h"; }
    }

    private Customization safeCustomization() {
        try {
            return customization.getCustomization();
        } catch (RuntimeException e) {
            return new Customization();
        }
    }

    private void remember(String msg) {
        unanswered.addFirst(Map.of("message", msg, "at", LocalDateTime.now().toString()));
        while (unanswered.size() > 50) unanswered.pollLast();
    }

    /** 30 messages par minute et par adresse IP. */
    private void checkRate(String ip) {
        long now = System.currentTimeMillis();
        Deque<Long> q = rate.computeIfAbsent(ip == null ? "?" : ip, k -> new ConcurrentLinkedDeque<>());
        while (!q.isEmpty() && now - q.peekFirst() > 60_000) q.pollFirst();
        if (q.size() >= 30) throw new RuntimeException("Trop de messages. Patientez une minute.");
        q.addLast(now);
        if (rate.size() > 5000) rate.clear();
    }

    /** Pour l'admin : intentions les plus demandées et questions non comprises. */
    public Map<String, Object> stats() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("intents", new TreeMap<>(intentCounts));
        m.put("unanswered", new ArrayList<>(unanswered));
        m.put("trainingPhrases", labels.size());
        m.put("vocabulary", vocab.size());
        m.put("model", "TF-IDF (mots + bigrammes) + k plus proches voisins (k=3, cosinus), seuil de confiance " + MIN_CONFIDENCE);
        return m;
    }

    /** Évaluation : leave-one-out sur les phrases d'exemple (exactitude). */
    public Map<String, Object> evaluate() {
        int ok = 0, n = 0;
        Map<String, int[]> perIntent = new TreeMap<>();
        List<String> phrases = new ArrayList<>();
        List<String> truth = new ArrayList<>();
        TRAINING.forEach((k, v) -> v.forEach(p -> { phrases.add(p); truth.add(k); }));
        for (int i = 0; i < phrases.size(); i++) {
            double[] saved = vectors.get(i);
            vectors.set(i, new double[saved.length]); // on retire l'exemple
            String pred = classify(phrases.get(i)).getKey();
            vectors.set(i, saved);
            boolean good = pred.equals(truth.get(i));
            if (good) ok++;
            n++;
            perIntent.computeIfAbsent(truth.get(i), k -> new int[2]);
            perIntent.get(truth.get(i))[0] += good ? 1 : 0;
            perIntent.get(truth.get(i))[1]++;
        }
        Map<String, Object> per = new LinkedHashMap<>();
        perIntent.forEach((k, v) -> per.put(k, AiDataLoader.round((double) v[0] / v[1], 2)));
        return Map.of("accuracy", AiDataLoader.round((double) ok / n, 3), "examples", n, "perIntent", per,
                "method", "Leave-one-out sur les phrases d'exemple");
    }
}
