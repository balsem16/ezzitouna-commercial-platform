package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.repository.ProductRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Prévision de rupture de stock et réapprovisionnement.
 *
 *  vitesse      = unités vendues sur 30 jours / 30   (unités / jour)
 *  couverture   = stock / vitesse                     (jours avant rupture)
 *  stock cible  = vitesse x 30 jours x 1.2 (20 % de stock de sécurité)
 *  à commander  = stock cible - stock actuel
 */
@Service
public class StockInsightService {

    private static final int WINDOW_DAYS = 30;
    private static final int TARGET_DAYS = 30;
    private static final double SAFETY = 1.2;

    private final AiDataLoader data;
    private final ProductRepository productRepository;

    public StockInsightService(AiDataLoader data, ProductRepository productRepository) {
        this.data = data;
        this.productRepository = productRepository;
    }


    @Transactional(readOnly = true)
    public Map<String, Object> analyse() {

        LocalDateTime since = LocalDateTime.now().minusDays(WINDOW_DAYS);

        Map<Long, Integer> sold = new HashMap<>();

        for (Order o : data.validOrders()) {

            if (o.getDateCommande().isBefore(since)) continue;

            for (OrderItem item : o.getItems()) {
                if (item.getProduct() != null) {
                    sold.merge(item.getProduct().getId(), AiDataLoader.quantity(item), Integer::sum);
                }
            }
        }

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String s : List.of("RUPTURE", "CRITIQUE", "ATTENTION", "OK", "DORMANT")) counts.put(s, 0);

        double stockValue = 0, dormantValue = 0;

        for (Product p : productRepository.findAll()) {

            int stock = p.getQuantity() == null ? 0 : p.getQuantity();
            int units = sold.getOrDefault(p.getId(), 0);
            double velocity = units / (double) WINDOW_DAYS;
            Double cover = velocity > 0 ? stock / velocity : null;
            double price = p.getPrice() == null ? 0 : p.getPrice();

            int target = (int) Math.ceil(velocity * TARGET_DAYS * SAFETY);
            int reorder = Math.max(0, target - stock);

            String status;
            if (stock <= 0) status = "RUPTURE";
            else if (cover != null && cover < 7) status = "CRITIQUE";
            else if (cover != null && cover < 14) status = "ATTENTION";
            else if (units == 0) status = "DORMANT";
            else status = "OK";

            counts.merge(status, 1, Integer::sum);
            stockValue += stock * price;
            if ("DORMANT".equals(status)) dormantValue += stock * price;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", p.getId());
            row.put("name", p.getName());
            row.put("image", p.getImage());
            row.put("category", p.getCategory() == null ? null : p.getCategory().getName());
            row.put("stock", stock);
            row.put("sold30Days", units);
            row.put("dailyVelocity", AiDataLoader.round(velocity, 2));
            row.put("daysOfCover", cover == null ? null : AiDataLoader.round(cover, 1));
            row.put("ruptureDate", cover == null || stock <= 0
                    ? null
                    : LocalDateTime.now().plusDays((long) Math.floor(cover)).toLocalDate().toString());
            row.put("suggestedReorder", reorder);
            row.put("status", status);
            rows.add(row);
        }

        List<String> order = List.of("RUPTURE", "CRITIQUE", "ATTENTION", "OK", "DORMANT");

        rows.sort((a, b) -> {
            int c = Integer.compare(order.indexOf((String) a.get("status")), order.indexOf((String) b.get("status")));
            if (c != 0) return c;
            Double ca = (Double) a.get("daysOfCover");
            Double cb = (Double) b.get("daysOfCover");
            return Double.compare(ca == null ? Double.MAX_VALUE : ca, cb == null ? Double.MAX_VALUE : cb);
        });

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("statusCounts", counts);
        kpis.put("stockValue", AiDataLoader.round(stockValue, 3));
        kpis.put("dormantValue", AiDataLoader.round(dormantValue, 3));
        kpis.put("toReorder", rows.stream().filter(r -> (Integer) r.get("suggestedReorder") > 0).count());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("kpis", kpis);
        result.put("products", rows);
        result.put("model", "Vitesse de vente sur 30 jours + 20 % de stock de sécurité");

        return result;
    }
}
