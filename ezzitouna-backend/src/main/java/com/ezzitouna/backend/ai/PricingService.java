package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.entity.OrderItem;
import com.ezzitouna.backend.entity.Product;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Promotions suggérées (prix dynamique "prudent").
 *
 * Pour chaque produit : vente par jour sur 60 jours, couverture de stock
 * (= stock / vente par jour) et ancienneté de la dernière vente.
 *
 *  - Stock dormant (aucune vente depuis 30 j, ou couverture > 120 j)
 *      -> promotion de 10 à 30 % selon la couverture.
 *  - Promotion active alors que la rupture approche (couverture < 10 j)
 *      -> arrêter la promotion (inutile de brader un produit qui part).
 *  - Produit qui se vend très vite (couverture < 7 j, sans promo)
 *      -> réapprovisionner (pas de remise).
 *
 * Effet attendu estimé avec une élasticité-prix de -1,5
 * (hypothèse classique pour des biens courants : -10 % de prix ≈ +15 % de ventes).
 * Hypothèse à affiner avec les vraies données (voir le notebook CRISP-DM).
 */
@Service
public class PricingService {

    static final double ELASTICITY = -1.5;
    static final int WINDOW_DAYS = 60;

    private final ProductRepository products;
    private final AiDataLoader data;

    public PricingService(ProductRepository products, AiDataLoader data) {
        this.products = products;
        this.data = data;
    }

    /** Remise conseillée (en %) selon la couverture de stock en jours. */
    static int suggestedDiscount(double coverDays, long daysSinceLastSale) {
        if (daysSinceLastSale >= 60 || coverDays >= 365) return 30;
        if (daysSinceLastSale >= 45 || coverDays >= 240) return 25;
        if (daysSinceLastSale >= 30 || coverDays >= 180) return 20;
        if (coverDays >= 120) return 15;
        return 10;
    }

    public Map<String, Object> suggestions() {

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime from = now.minusDays(WINDOW_DAYS);

        Map<Long, Integer> sold = new HashMap<>();
        Map<Long, LocalDateTime> lastSale = new HashMap<>();

        for (Order o : data.validOrders()) {
            for (OrderItem i : o.getItems()) {
                if (i.getProduct() == null) continue;
                Long id = i.getProduct().getId();
                lastSale.merge(id, o.getDateCommande(), (a, b) -> a.isAfter(b) ? a : b);
                if (o.getDateCommande().isAfter(from)) sold.merge(id, AiDataLoader.quantity(i), Integer::sum);
            }
        }

        List<Map<String, Object>> list = new ArrayList<>();
        double dormantValue = 0;

        for (Product p : products.findAll()) {

            int stock = p.getQuantity() == null ? 0 : p.getQuantity();
            double price = p.getPrice() == null ? 0 : p.getPrice();
            int qty = sold.getOrDefault(p.getId(), 0);
            double perDay = (double) qty / WINDOW_DAYS;
            double cover = perDay > 0 ? stock / perDay : (stock > 0 ? 9999 : 0);
            long sinceLast = lastSale.containsKey(p.getId())
                    ? ChronoUnit.DAYS.between(lastSale.get(p.getId()), now)
                    : (p.getId() == null ? 999 : 999);
            boolean promo = PriceUtils.isPromotionActive(p, now);

            String action = null;
            String reason = null;
            int discount = 0;

            if (stock > 0 && !promo && (sinceLast >= 30 || cover >= 120)) {
                action = "PROMOTION";
                discount = suggestedDiscount(cover, sinceLast);
                reason = sinceLast >= 999 ? "Jamais vendu" :
                        sinceLast >= 30 ? "Aucune vente depuis " + sinceLast + " jours"
                                : "Stock pour " + Math.round(cover) + " jours au rythme actuel";
                dormantValue += stock * price;
            } else if (promo && perDay > 0 && cover < 10) {
                action = "STOP_PROMOTION";
                reason = "Rupture prévue dans " + Math.max(0, Math.round(cover)) + " jours : la remise n'est plus utile";
            } else if (!promo && perDay > 0 && cover < 7) {
                action = "REORDER";
                reason = "Se vend vite : stock pour " + Math.round(cover) + " jours";
            }

            if (action == null) continue;

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("name", p.getName());
            m.put("image", p.getImage());
            m.put("price", price);
            m.put("stock", stock);
            m.put("soldLast60Days", qty);
            m.put("perDay", AiDataLoader.round(perDay, 2));
            m.put("coverDays", cover >= 9999 ? null : (int) Math.round(cover));
            m.put("daysSinceLastSale", sinceLast >= 999 ? null : sinceLast);
            m.put("promotionActive", promo);
            m.put("action", action);
            m.put("reason", reason);

            if ("PROMOTION".equals(action)) {
                double newPrice = PriceUtils.round(price * (1 - discount / 100.0));
                // Ventes attendues sur 30 jours : base = rythme actuel (au moins 1 vente si dormant)
                double base30 = Math.max(perDay * 30, 1);
                double uplift = -ELASTICITY * discount / 100.0;
                double expected30 = Math.min(stock, base30 * (1 + uplift));
                m.put("suggestedDiscount", discount);
                m.put("newPrice", newPrice);
                m.put("expectedSales30Days", AiDataLoader.round(expected30, 1));
                m.put("expectedRevenue30Days", AiDataLoader.round(expected30 * newPrice, 3));
                m.put("cashFreed", AiDataLoader.round(expected30 * newPrice, 3));
            }
            list.add(m);
        }

        list.sort(Comparator.comparing((Map<String, Object> m) -> String.valueOf(m.get("action")))
                .thenComparing(m -> -((Number) m.get("stock")).doubleValue()));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("suggestions", list);
        res.put("dormantStockValue", AiDataLoader.round(dormantValue, 3));
        res.put("count", Map.of(
                "PROMOTION", list.stream().filter(m -> "PROMOTION".equals(m.get("action"))).count(),
                "STOP_PROMOTION", list.stream().filter(m -> "STOP_PROMOTION".equals(m.get("action"))).count(),
                "REORDER", list.stream().filter(m -> "REORDER".equals(m.get("action"))).count()));
        res.put("model", "Règles sur la couverture de stock (60 j) + élasticité-prix supposée " + ELASTICITY);
        return res;
    }
}
