package com.ezzitouna.backend.ai;

import com.ezzitouna.backend.entity.Order;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;

/**
 * Prévision des ventes (séries temporelles).
 *
 * Modèle : décomposition tendance + saisonnalité hebdomadaire
 *
 *     y(t) = a + b.t + s(jour de la semaine) + bruit
 *
 *  1. a et b : régression linéaire (moindres carrés) sur l'historique.
 *  2. s(j)   : moyenne des résidus pour chaque jour de la semaine.
 *  3. Intervalle de confiance à 95 % : ± 1.96 x écart-type des résidus.
 *  4. Évaluation : backtest sur les 14 derniers jours (WAPE, MAE).
 */
@Service
public class ForecastService {

    private static final int HISTORY_DAYS = 90;
    private static final int BACKTEST_DAYS = 14;

    private final AiDataLoader data;

    public ForecastService(AiDataLoader data) {
        this.data = data;
    }


    /** Résultat d'un ajustement du modèle. */
    private static class Fit {
        double a, b, sigma;
        double[] seasonal = new double[7];
    }


    private static Fit fit(double[] y, LocalDate start) {

        int n = y.length;
        Fit f = new Fit();

        if (n == 0) return f;

        // ---- régression linéaire y = a + b.t ----
        double meanT = (n - 1) / 2.0;
        double meanY = Arrays.stream(y).average().orElse(0);

        double num = 0, den = 0;
        for (int t = 0; t < n; t++) {
            num += (t - meanT) * (y[t] - meanY);
            den += (t - meanT) * (t - meanT);
        }

        f.b = den == 0 ? 0 : num / den;
        f.a = meanY - f.b * meanT;

        // ---- saisonnalité hebdomadaire (moyenne des résidus) ----
        double[] sum = new double[7];
        int[] count = new int[7];

        for (int t = 0; t < n; t++) {
            int dow = start.plusDays(t).getDayOfWeek().getValue() - 1;
            sum[dow] += y[t] - (f.a + f.b * t);
            count[dow]++;
        }

        for (int d = 0; d < 7; d++) {
            f.seasonal[d] = count[d] == 0 ? 0 : sum[d] / count[d];
        }

        // ---- écart-type des résidus ----
        double ss = 0;
        for (int t = 0; t < n; t++) {
            double r = y[t] - predict(f, t, start);
            ss += r * r;
        }

        f.sigma = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;

        return f;
    }

    private static double predict(Fit f, int t, LocalDate start) {

        int dow = start.plusDays(t).getDayOfWeek().getValue() - 1;

        return Math.max(0, f.a + f.b * t + f.seasonal[dow]);
    }


    @Transactional(readOnly = true)
    public Map<String, Object> forecast(int horizon) {

        horizon = Math.max(1, Math.min(horizon, 60));

        List<Order> orders = data.validOrders();

        Map<String, Object> result = new LinkedHashMap<>();

        LocalDate today = LocalDate.now();

        if (orders.isEmpty()) {
            result.put("history", List.of());
            result.put("forecast", List.of());
            result.put("metrics", Map.of());
            result.put("insights", List.of("Pas encore assez de commandes pour faire une prévision."));
            return result;
        }

        LocalDate first = orders.get(0).getDateCommande().toLocalDate();
        LocalDate start = first.isAfter(today.minusDays(HISTORY_DAYS - 1))
                ? first
                : today.minusDays(HISTORY_DAYS - 1);

        int n = (int) (today.toEpochDay() - start.toEpochDay()) + 1;

        double[] revenue = new double[n];
        double[] count = new double[n];

        for (Order o : orders) {
            int t = (int) (o.getDateCommande().toLocalDate().toEpochDay() - start.toEpochDay());
            if (t >= 0 && t < n) {
                revenue[t] += AiDataLoader.total(o);
                count[t] += 1;
            }
        }

        Fit fRevenue = fit(revenue, start);
        Fit fCount = fit(count, start);

        // ---------------- historique ----------------
        List<Map<String, Object>> history = new ArrayList<>();

        for (int t = 0; t < n; t++) {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("date", start.plusDays(t).toString());
            p.put("revenue", AiDataLoader.round(revenue[t], 3));
            p.put("orders", (int) count[t]);
            p.put("fitted", AiDataLoader.round(predict(fRevenue, t, start), 3));
            history.add(p);
        }

        // ---------------- prévision ----------------
        List<Map<String, Object>> forecast = new ArrayList<>();
        double next7 = 0, nextTotal = 0, next7Orders = 0;

        for (int h = 1; h <= horizon; h++) {

            int t = n - 1 + h;
            double yHat = predict(fRevenue, t, start);
            double band = 1.96 * fRevenue.sigma;

            Map<String, Object> p = new LinkedHashMap<>();
            p.put("date", start.plusDays(t).toString());
            p.put("revenue", AiDataLoader.round(yHat, 3));
            p.put("low", AiDataLoader.round(Math.max(0, yHat - band), 3));
            p.put("high", AiDataLoader.round(yHat + band, 3));
            p.put("orders", AiDataLoader.round(predict(fCount, t, start), 1));
            forecast.add(p);

            nextTotal += yHat;
            if (h <= 7) {
                next7 += yHat;
                next7Orders += predict(fCount, t, start);
            }
        }

        // ---------------- backtest ----------------
        Map<String, Object> metrics = new LinkedHashMap<>();

        if (n >= BACKTEST_DAYS + 14) {

            int train = n - BACKTEST_DAYS;
            Fit fb = fit(Arrays.copyOf(revenue, train), start);

            double absErr = 0, actual = 0;

            for (int t = train; t < n; t++) {
                absErr += Math.abs(revenue[t] - predict(fb, t, start));
                actual += revenue[t];
            }

            double wape = actual == 0 ? 1 : absErr / actual;

            metrics.put("mae", AiDataLoader.round(absErr / BACKTEST_DAYS, 3));
            metrics.put("wape", AiDataLoader.round(wape, 3));
            metrics.put("accuracy", AiDataLoader.round(Math.max(0, 1 - wape), 3));
        } else {
            metrics.put("accuracy", null);
        }

        metrics.put("historyDays", n);
        metrics.put("trendPerDay", AiDataLoader.round(fRevenue.b, 3));
        metrics.put("next7Revenue", AiDataLoader.round(next7, 3));
        metrics.put("next7Orders", AiDataLoader.round(next7Orders, 1));
        metrics.put("horizonRevenue", AiDataLoader.round(nextTotal, 3));
        metrics.put("sigma", AiDataLoader.round(fRevenue.sigma, 3));

        // ---------------- jours de la semaine ----------------
        List<Map<String, Object>> weekdays = new ArrayList<>();
        int best = 0;

        for (int d = 0; d < 7; d++) {
            if (fRevenue.seasonal[d] > fRevenue.seasonal[best]) best = d;

            Map<String, Object> w = new LinkedHashMap<>();
            w.put("day", dayName(d));
            w.put("effect", AiDataLoader.round(fRevenue.seasonal[d], 3));
            weekdays.add(w);
        }

        // ---------------- insights en français ----------------
        List<String> insights = new ArrayList<>();

        if (fRevenue.b > 0.05) {
            insights.add(String.format(Locale.FRANCE,
                    "Tendance en hausse : environ +%.2f DT de ventes par jour.", fRevenue.b));
        } else if (fRevenue.b < -0.05) {
            insights.add(String.format(Locale.FRANCE,
                    "Tendance en baisse : environ %.2f DT de ventes par jour. Pensez à une promotion.", fRevenue.b));
        } else {
            insights.add("Les ventes sont stables sur la période.");
        }

        insights.add("Meilleur jour de vente : " + dayName(best) + ".");

        insights.add(String.format(Locale.FRANCE,
                "Prévision des 7 prochains jours : %.3f DT (~%.0f commandes).", next7, next7Orders));

        if (n < 28) {
            insights.add("Historique court (" + n + " jours) : la prévision deviendra plus fiable avec plus de données.");
        }

        result.put("history", history);
        result.put("forecast", forecast);
        result.put("weekdays", weekdays);
        result.put("metrics", metrics);
        result.put("insights", insights);
        result.put("model", "Régression linéaire + saisonnalité hebdomadaire");

        return result;
    }

    private static String dayName(int index) {

        String name = DayOfWeek.of(index + 1).getDisplayName(TextStyle.FULL, Locale.FRENCH);

        return name.substring(0, 1).toUpperCase() + name.substring(1);
    }
}
