package com.ezzitouna.backend.ai;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Endpoints "Intelligence artificielle / Data Science".
 *
 * Public :
 *   GET  /ai/recommendations/product/{id}   produits recommandés
 *   POST /ai/recommendations/cart           recommandations pour un panier
 *   GET  /ai/trending                       tendances du moment
 *   GET  /ai/reviews/product/{id}           sentiment des avis d'un produit
 *
 * Admin :
 *   GET  /ai/forecast?days=14               prévision des ventes
 *   GET  /ai/customers                      segmentation RFM
 *   GET  /ai/stock                          prévision de rupture de stock
 *   GET  /ai/orders/risk                    score de risque des commandes
 *   GET  /ai/reviews                        sentiment global
 */
@RestController
@RequestMapping("/ai")
public class AiController {

    private final RecommendationService recommendations;
    private final ForecastService forecast;
    private final CustomerInsightService customers;
    private final StockInsightService stock;
    private final RiskService risk;
    private final SentimentService sentiment;

    public AiController(
            RecommendationService recommendations,
            ForecastService forecast,
            CustomerInsightService customers,
            StockInsightService stock,
            RiskService risk,
            SentimentService sentiment
    ) {
        this.recommendations = recommendations;
        this.forecast = forecast;
        this.customers = customers;
        this.stock = stock;
        this.risk = risk;
        this.sentiment = sentiment;
    }


    // ---------------- PUBLIC ----------------

    @GetMapping("/recommendations/product/{id}")
    public List<Map<String, Object>> forProduct(
            @PathVariable Long id,
            @RequestParam(defaultValue = "4") int limit
    ) {
        return recommendations.forProduct(id, clamp(limit));
    }

    @PostMapping("/recommendations/cart")
    public List<Map<String, Object>> forCart(
            @RequestBody(required = false) Map<String, List<Long>> body,
            @RequestParam(defaultValue = "4") int limit
    ) {
        return recommendations.forCart(body == null ? null : body.get("productIds"), clamp(limit));
    }

    @GetMapping("/trending")
    public List<Map<String, Object>> trending(
            @RequestParam(defaultValue = "8") int limit
    ) {
        return recommendations.trending(clamp(limit));
    }

    @GetMapping("/reviews/product/{id}")
    public Map<String, Object> productSentiment(@PathVariable Long id) {
        return sentiment.forProduct(id);
    }


    // ---------------- ADMIN ----------------

    @GetMapping("/forecast")
    public Map<String, Object> forecast(
            @RequestParam(defaultValue = "14") int days
    ) {
        return forecast.forecast(days);
    }

    @GetMapping("/customers")
    public Map<String, Object> customers() {
        return customers.segments();
    }

    @GetMapping("/stock")
    public Map<String, Object> stock() {
        return stock.analyse();
    }

    @GetMapping("/orders/risk")
    public Map<String, Object> orderRisk() {
        return risk.scoreActiveOrders();
    }

    @GetMapping("/reviews")
    public Map<String, Object> reviews() {
        return sentiment.overview();
    }


    private static int clamp(int limit) {
        return Math.max(1, Math.min(limit, 24));
    }
}
