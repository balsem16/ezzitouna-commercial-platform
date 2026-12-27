package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.repository.CategoryRepository;
import com.ezzitouna.backend.repository.OrderItemRepository;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.UserRepository;
import com.ezzitouna.backend.util.PriceUtils;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class DashboardService {

    private static final List<String> STATUSES = List.of(
            "EN_ATTENTE", "EN_PREPARATION", "EXPEDIEE", "LIVREE", "ANNULEE"
    );

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;


    public DashboardService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            OrderItemRepository orderItemRepository
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
    }


    // =========================================================
    // DASHBOARD STATISTICS
    // =========================================================
    // Chiffre d'affaires = UNIQUEMENT les commandes LIVREE.
    // "Ventes" (graphique) = commandes non annulées, par jour
    // de commande.
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getStatistics() {

        Map<String, Object> stats = new LinkedHashMap<>();

        List<Order> orders = orderRepository.findAll();

        LocalDate today = LocalDate.now();
        LocalDateTime monthStart = today.withDayOfMonth(1).atStartOfDay();


        // ---------------- compteurs simples ----------------

        stats.put("products", productRepository.count());
        stats.put("categories", categoryRepository.count());
        stats.put("users", userRepository.count());   // comptes admin
        stats.put("admins", userRepository.count());
        stats.put("orders", orders.size());


        // ---------------- commandes par statut ----------------

        Map<String, Long> byStatus = new LinkedHashMap<>();

        for (String status : STATUSES) {
            byStatus.put(status, 0L);
        }

        for (Order order : orders) {
            byStatus.merge(status(order), 1L, Long::sum);
        }

        stats.put("ordersByStatus", byStatus);
        stats.put("pendingOrders", byStatus.get("EN_ATTENTE"));

        long unassigned = orders.stream()
                .filter(o -> o.getAdmin() == null && !isFinal(o))
                .count();

        stats.put("unassignedOrders", unassigned);


        // ---------------- chiffre d'affaires ----------------

        double revenue = 0.0;
        double revenueThisMonth = 0.0;
        long delivered = 0;

        for (Order order : orders) {

            if (!"LIVREE".equals(status(order))) {
                continue;
            }

            double total = order.getTotal() == null ? 0.0 : order.getTotal();

            revenue += total;
            delivered++;

            LocalDateTime done = order.getCompletedDate() != null
                    ? order.getCompletedDate()
                    : order.getDateCommande();

            if (done != null && !done.isBefore(monthStart)) {
                revenueThisMonth += total;
            }
        }

        stats.put("revenue", PriceUtils.round(revenue));
        stats.put("revenueThisMonth", PriceUtils.round(revenueThisMonth));
        stats.put("averageOrderValue",
                delivered == 0 ? 0.0 : PriceUtils.round(revenue / delivered));


        // ---------------- activité ----------------

        long ordersToday = orders.stream()
                .filter(o -> o.getDateCommande() != null
                        && o.getDateCommande().toLocalDate().equals(today))
                .count();

        long ordersThisMonth = orders.stream()
                .filter(o -> o.getDateCommande() != null
                        && !o.getDateCommande().isBefore(monthStart))
                .count();

        stats.put("ordersToday", ordersToday);
        stats.put("ordersThisMonth", ordersThisMonth);

        long finished = byStatus.get("LIVREE") + byStatus.get("ANNULEE");

        stats.put("cancellationRate",
                finished == 0 ? 0.0
                        : Math.round(byStatus.get("ANNULEE") * 1000.0 / finished) / 10.0);

        // Clients uniques = numéros de téléphone distincts
        long customers = orders.stream()
                .map(Order::getTelephone)
                .filter(Objects::nonNull)
                .map(t -> {
                    String d = t.replaceAll("\\D", "");
                    return d.length() > 8 ? d.substring(d.length() - 8) : d;
                })
                .distinct()
                .count();

        stats.put("customers", customers);


        // ---------------- ventes des 30 derniers jours ----------------

        Map<LocalDate, double[]> days = new LinkedHashMap<>();

        for (int i = 29; i >= 0; i--) {
            days.put(today.minusDays(i), new double[]{0, 0});
        }

        for (Order order : orders) {

            if (order.getDateCommande() == null || "ANNULEE".equals(status(order))) {
                continue;
            }

            double[] day = days.get(order.getDateCommande().toLocalDate());

            if (day != null) {
                day[0] += 1;
                day[1] += order.getTotal() == null ? 0.0 : order.getTotal();
            }
        }

        List<Map<String, Object>> sales = new ArrayList<>();

        days.forEach((date, v) -> {
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("date", date.toString());
            point.put("orders", (long) v[0]);
            point.put("amount", PriceUtils.round(v[1]));
            sales.add(point);
        });

        stats.put("salesLast30Days", sales);


        // ---------------- meilleures ventes (top 5) ----------------

        List<Map<String, Object>> best = new ArrayList<>();

        for (Object[] row : orderItemRepository.findBestSellingProducts()) {

            if (best.size() >= 5) {
                break;
            }

            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", row[0]);
            p.put("name", row[1]);
            p.put("quantity", row[2]);
            p.put("amount", row[3] == null ? 0.0 : PriceUtils.round(((Number) row[3]).doubleValue()));
            best.add(p);
        }

        stats.put("bestSellingProducts", best);


        // ---------------- stock faible ----------------

        List<Map<String, Object>> lowStock = new ArrayList<>();

        for (Object[] row : productRepository.findLowStockProducts()) {

            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", row[0]);
            p.put("name", row[1]);
            p.put("quantity", row[2] == null ? 0 : row[2]);
            lowStock.add(p);
        }

        stats.put("lowStockProducts", lowStock);


        // ---------------- dernières commandes ----------------

        List<Map<String, Object>> recent = new ArrayList<>();

        for (Order order : orderRepository.findTop6ByOrderByDateCommandeDesc()) {

            Map<String, Object> o = new LinkedHashMap<>();
            o.put("id", order.getId());
            o.put("reference", order.getReference());
            o.put("client", (nz(order.getPrenom()) + " " + nz(order.getNom())).trim());
            o.put("ville", order.getVille());
            o.put("total", order.getTotal());
            o.put("status", status(order));
            o.put("dateCommande", order.getDateCommande());
            recent.add(o);
        }

        stats.put("recentOrders", recent);

        return stats;
    }


    private static String status(Order order) {

        return order.getStatus() == null
                ? "EN_ATTENTE"
                : order.getStatus().trim().toUpperCase();
    }

    private static boolean isFinal(Order order) {

        String s = status(order);

        return "LIVREE".equals(s) || "ANNULEE".equals(s);
    }

    private static String nz(String value) {

        return value == null ? "" : value;
    }
}
