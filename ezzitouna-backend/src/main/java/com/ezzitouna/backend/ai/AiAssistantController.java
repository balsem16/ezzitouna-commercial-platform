package com.ezzitouna.backend.ai;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Public :
 *   GET  /ai/search?q=zit%20zitoun     recherche intelligente (fautes, darija, synonymes)
 *   POST /ai/chat { message, context } assistant client
 * Admin :
 *   GET  /ai/chat/stats                 intentions + questions non comprises
 *   GET  /ai/chat/evaluate              exactitude du modèle (leave-one-out)
 *   GET  /ai/pricing                    promotions suggérées
 *   GET  /ai/anomalies?days=30          commandes suspectes
 */
@RestController
@RequestMapping("/ai")
public class AiAssistantController {

    private final SmartSearchService search;
    private final ChatbotService chatbot;
    private final PricingService pricing;
    private final AnomalyService anomalies;

    public AiAssistantController(SmartSearchService search, ChatbotService chatbot,
                                 PricingService pricing, AnomalyService anomalies) {
        this.search = search;
        this.chatbot = chatbot;
        this.pricing = pricing;
        this.anomalies = anomalies;
    }

    @GetMapping("/search")
    public Map<String, Object> search(@RequestParam("q") String q, @RequestParam(defaultValue = "12") int limit) {
        return search.search(q, Math.min(50, Math.max(1, limit)));
    }

    @PostMapping("/chat")
    @SuppressWarnings("unchecked")
    public Map<String, Object> chat(@RequestBody Map<String, Object> body, HttpServletRequest http) {
        Object ctx = body == null ? null : body.get("context");
        return chatbot.reply(
                body == null ? null : String.valueOf(body.getOrDefault("message", "")),
                ctx instanceof Map ? (Map<String, Object>) ctx : null,
                http.getRemoteAddr());
    }

    @GetMapping("/chat/stats")
    public Map<String, Object> chatStats() {
        return chatbot.stats();
    }

    @GetMapping("/chat/evaluate")
    public Map<String, Object> chatEvaluate() {
        return chatbot.evaluate();
    }

    @GetMapping("/pricing")
    public Map<String, Object> pricing() {
        return pricing.suggestions();
    }

    @GetMapping("/anomalies")
    public Map<String, Object> anomalies(@RequestParam(defaultValue = "30") int days) {
        return anomalies.detect(Math.min(365, Math.max(1, days)));
    }
}
