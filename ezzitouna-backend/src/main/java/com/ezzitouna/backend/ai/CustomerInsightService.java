package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Segmentation clients RFM (Récence, Fréquence, Montant).
 *
 *  R = jours depuis la dernière commande (plus petit = mieux)
 *  F = nombre de commandes non annulées
 *  M = montant total dépensé
 *
 * Chaque dimension reçoit une note de 1 à 5 par quintiles (rang),
 * puis une règle classique transforme (R, F) en segment marketing.
 */
@Service
public class CustomerInsightService {

    private static final Map<String, String[]> SEGMENTS = new LinkedHashMap<>();

    static {
        SEGMENTS.put("Champions", new String[]{
                "Achètent souvent et récemment.", "Remerciez-les, offrez un avantage VIP."});
        SEGMENTS.put("Fidèles", new String[]{
                "Commandent régulièrement.", "Proposez des offres sur leurs produits habituels."});
        SEGMENTS.put("Nouveaux", new String[]{
                "Première commande récente.", "Accueillez-les et encouragez une 2e commande."});
        SEGMENTS.put("Potentiels", new String[]{
                "Clients récents avec une fréquence moyenne.", "Recommandez des produits complémentaires."});
        SEGMENTS.put("À risque", new String[]{
                "Bons clients qui ne commandent plus.", "Relancez-les avec une promotion personnalisée."});
        SEGMENTS.put("Perdus", new String[]{
                "Peu de commandes, il y a longtemps.", "Campagne de réactivation ou ignorer."});
    }

    private final AiDataLoader data;

    public CustomerInsightService(AiDataLoader data) {
        this.data = data;
    }


    private static class Customer {
        String key, name, telephone, email, ville;
        int frequency, cancelled;
        double monetary;
        LocalDate first, last;
        int r, f, m;
        String segment;
    }


    @Transactional(readOnly = true)
    public Map<String, Object> segments() {

        Map<String, Customer> customers = new LinkedHashMap<>();

        for (Order o : data.allOrders()) {

            String key = AiDataLoader.customerKey(o);
            Customer c = customers.computeIfAbsent(key, k -> new Customer());

            c.key = key;
            c.name = ((o.getPrenom() == null ? "" : o.getPrenom()) + " "
                    + (o.getNom() == null ? "" : o.getNom())).trim();
            c.telephone = o.getTelephone();
            if (o.getEmail() != null) c.email = o.getEmail();
            if (o.getVille() != null) c.ville = o.getVille();

            if ("ANNULEE".equals(AiDataLoader.status(o))) {
                c.cancelled++;
                continue;
            }

            LocalDate d = o.getDateCommande().toLocalDate();

            c.frequency++;
            c.monetary += AiDataLoader.total(o);
            if (c.first == null || d.isBefore(c.first)) c.first = d;
            if (c.last == null || d.isAfter(c.last)) c.last = d;
        }

        // Seuls les clients avec au moins une commande valide sont segmentés
        List<Customer> list = new ArrayList<>();
        for (Customer c : customers.values()) {
            if (c.frequency > 0) list.add(c);
        }

        LocalDate today = LocalDate.now();

        // ---- notes par quintiles (rang) ----
        scoreByRank(list, c -> -(double) ChronoUnit.DAYS.between(c.last, today), (c, s) -> c.r = s);
        scoreByRank(list, c -> (double) c.frequency, (c, s) -> c.f = s);
        scoreByRank(list, c -> c.monetary, (c, s) -> c.m = s);

        for (Customer c : list) {
            c.segment = segment(c);
        }

        // ---- résumé par segment ----
        List<Map<String, Object>> summary = new ArrayList<>();
        double totalRevenue = list.stream().mapToDouble(c -> c.monetary).sum();

        for (Map.Entry<String, String[]> e : SEGMENTS.entrySet()) {

            long count = list.stream().filter(c -> e.getKey().equals(c.segment)).count();
            double revenue = list.stream()
                    .filter(c -> e.getKey().equals(c.segment))
                    .mapToDouble(c -> c.monetary).sum();

            Map<String, Object> s = new LinkedHashMap<>();
            s.put("segment", e.getKey());
            s.put("description", e.getValue()[0]);
            s.put("action", e.getValue()[1]);
            s.put("customers", count);
            s.put("revenue", AiDataLoader.round(revenue, 3));
            s.put("revenueShare", totalRevenue == 0 ? 0 : AiDataLoader.round(revenue / totalRevenue, 3));
            summary.add(s);
        }

        // ---- liste des clients (meilleurs d'abord) ----
        list.sort((a, b) -> Double.compare(b.monetary, a.monetary));

        List<Map<String, Object>> rows = new ArrayList<>();

        for (Customer c : list.subList(0, Math.min(300, list.size()))) {

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", c.name);
            row.put("telephone", c.telephone);
            row.put("email", c.email);
            row.put("ville", c.ville);
            row.put("orders", c.frequency);
            row.put("cancelled", c.cancelled);
            row.put("totalSpent", AiDataLoader.round(c.monetary, 3));
            row.put("averageBasket", AiDataLoader.round(c.monetary / c.frequency, 3));
            row.put("firstOrder", c.first.toString());
            row.put("lastOrder", c.last.toString());
            row.put("recencyDays", ChronoUnit.DAYS.between(c.last, today));
            row.put("rfm", "" + c.r + c.f + c.m);
            row.put("segment", c.segment);
            rows.add(row);
        }

        // ---- indicateurs ----
        long repeat = list.stream().filter(c -> c.frequency > 1).count();

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("customers", list.size());
        kpis.put("repeatRate", list.isEmpty() ? 0 : AiDataLoader.round(repeat / (double) list.size(), 3));
        kpis.put("averageLifetimeValue", list.isEmpty() ? 0 : AiDataLoader.round(totalRevenue / list.size(), 3));
        kpis.put("top20RevenueShare", top20Share(list, totalRevenue));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("kpis", kpis);
        result.put("segments", summary);
        result.put("customers", rows);
        result.put("model", "Segmentation RFM par quintiles");

        return result;
    }


    // Part du CA réalisée par les 20 % meilleurs clients (loi de Pareto)
    private static double top20Share(List<Customer> sortedDesc, double total) {

        if (sortedDesc.isEmpty() || total == 0) return 0;

        int top = Math.max(1, (int) Math.ceil(sortedDesc.size() * 0.2));
        double sum = 0;

        for (int i = 0; i < top; i++) sum += sortedDesc.get(i).monetary;

        return AiDataLoader.round(sum / total, 3);
    }


    private static String segment(Customer c) {

        if (c.r >= 4 && c.f >= 4) return "Champions";
        if (c.f >= 4) return "Fidèles";
        if (c.r >= 4 && c.frequency == 1) return "Nouveaux";
        if (c.r <= 2 && c.f >= 3) return "À risque";
        if (c.r <= 2) return "Perdus";
        return "Potentiels";
    }


    /** Donne une note 1..5 selon le rang (quintile) de la valeur. */
    private static void scoreByRank(
            List<Customer> list,
            java.util.function.ToDoubleFunction<Customer> value,
            java.util.function.ObjIntConsumer<Customer> setter
    ) {

        int n = list.size();
        if (n == 0) return;

        List<Customer> sorted = new ArrayList<>(list);
        sorted.sort(Comparator.comparingDouble(value));

        int i = 0;
        while (i < n) {

            // les valeurs égales reçoivent la même note
            int j = i;
            double v = value.applyAsDouble(sorted.get(i));
            while (j + 1 < n && value.applyAsDouble(sorted.get(j + 1)) == v) j++;

            double midRank = (i + j) / 2.0;
            int score = n == 1 ? 3 : 1 + (int) Math.min(4, Math.floor(midRank / n * 5));

            for (int k = i; k <= j; k++) setter.accept(sorted.get(k), score);

            i = j + 1;
        }
    }
}
