package com.ezzitouna.backend.service;

import com.ezzitouna.backend.entity.Order;
import com.ezzitouna.backend.repository.CategoryRepository;
import com.ezzitouna.backend.repository.OrderItemRepository;
import com.ezzitouna.backend.repository.OrderRepository;
import com.ezzitouna.backend.repository.ProductRepository;
import com.ezzitouna.backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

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

    public Map<String, Object> getStatistics() {

        Map<String, Object> stats =
                new HashMap<>();


        // =====================================================
        // PRODUCTS
        // =====================================================

        stats.put(
                "products",
                productRepository.count()
        );


        // =====================================================
        // CATEGORIES
        // =====================================================

        stats.put(
                "categories",
                categoryRepository.count()
        );


        // =====================================================
        // GET ALL ORDERS
        // =====================================================

        List<Order> orders =
                orderRepository.findAll();


        // =====================================================
        // TOTAL ORDERS
        // =====================================================

        stats.put(
                "orders",
                orders.size()
        );


        // =====================================================
        // USERS
        // =====================================================

        stats.put(
                "users",
                userRepository.count()
        );


        // =====================================================
        // PENDING ORDERS
        // =====================================================

        long pendingOrders =
                orders.stream()
                        .filter(order ->
                                order.getStatus() != null
                                        &&
                                        order.getStatus()
                                                .equalsIgnoreCase("EN_ATTENTE")
                        )
                        .count();


        stats.put(
                "pendingOrders",
                pendingOrders
        );


        // =====================================================
        // GLOBAL REVENUE
        // =====================================================
        //
        // IMPORTANT :
        //
        // Le chiffre d'affaires global contient UNIQUEMENT
        // les commandes LIVREES.
        //
        // EN_ATTENTE       -> NON comptée
        // EN_PREPARATION   -> NON comptée
        // EXPEDIEE         -> NON comptée
        // ANNULEE          -> NON comptée
        // LIVREE           -> comptée
        //
        // Exemple :
        //
        // Commande 1 = 20 DT  -> EN_ATTENTE      -> 0
        // Commande 2 = 15 DT  -> EN_PREPARATION  -> 0
        // Commande 3 = 30 DT  -> LIVREE          -> 30
        // Commande 4 = 10 DT  -> ANNULEE         -> 0
        //
        // Revenue Dashboard = 30 DT
        //
        // =====================================================

        double revenue = 0.0;


        for (Order order : orders) {

            if (order.getTotal() != null
                    && order.getStatus() != null
                    && order.getStatus()
                    .equalsIgnoreCase("LIVREE")) {

                revenue += order.getTotal();

            }

        }


        stats.put(
                "revenue",
                revenue
        );


        // =====================================================
        // BEST SELLING PRODUCTS
        // =====================================================

        List<Map<String, Object>> bestSellingProducts =
                new ArrayList<>();


        List<Object[]> result =
                orderItemRepository
                        .findBestSellingProducts();


        for (Object[] row : result) {

            Map<String, Object> product =
                    new HashMap<>();


            product.put(
                    "name",
                    row[0]
            );


            product.put(
                    "quantity",
                    row[1]
            );


            bestSellingProducts.add(product);

        }


        stats.put(
                "bestSellingProducts",
                bestSellingProducts
        );


        // =====================================================
        // LOW STOCK PRODUCTS
        // =====================================================

        List<Map<String, Object>> lowStockProducts =
                new ArrayList<>();


        List<Object[]> lowStock =
                productRepository
                        .findLowStockProducts();


        for (Object[] row : lowStock) {

            Map<String, Object> product =
                    new HashMap<>();


            product.put(
                    "name",
                    row[0]
            );


            product.put(
                    "quantity",
                    row[1]
            );


            lowStockProducts.add(product);

        }


        stats.put(
                "lowStockProducts",
                lowStockProducts
        );


        // =====================================================
        // RETURN STATISTICS
        // =====================================================

        return stats;

    }

}
