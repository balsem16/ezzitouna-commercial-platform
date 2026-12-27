package com.ezzitouna.backend.config;

import com.ezzitouna.backend.service.OrderService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Mise à jour de la base au démarrage.
 *
 * 1) Ajoute les nouvelles colonnes si elles manquent
 *    (au cas où ddl-auto=update ne les a pas créées).
 * 2) Donne une référence / un sous-total aux anciennes commandes.
 *
 * Aucune erreur ici n'arrête l'application : elles sont
 * seulement écrites dans les logs.
 */
@Component
public class DatabaseUpgrade {

    private static final Logger log = LoggerFactory.getLogger(DatabaseUpgrade.class);

    private static final List<String> STATEMENTS = List.of(
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS reference VARCHAR(30)",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS ville VARCHAR(100)",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS notes VARCHAR(1000)",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50)",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS taken_at TIMESTAMP",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS subtotal DOUBLE PRECISION",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS shipping_fee DOUBLE PRECISION",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN DEFAULT FALSE",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(100)",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS admin_note VARCHAR(2000)",
            "CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_reference ON orders(reference)",
            "ALTER TABLE IF EXISTS order_items ADD COLUMN IF NOT EXISTS unit_price DOUBLE PRECISION",
            "ALTER TABLE IF EXISTS order_items ADD COLUMN IF NOT EXISTS product_name VARCHAR(255)",
            // Valeurs par défaut pour les anciennes lignes
            "UPDATE orders SET updated_at = COALESCE(completed_date, date_commande, NOW()) WHERE updated_at IS NULL",
            "UPDATE orders SET stock_deducted = FALSE WHERE stock_deducted IS NULL",
            "ALTER TABLE IF EXISTS orders ADD COLUMN IF NOT EXISTS discount DOUBLE PRECISION",
            "UPDATE orders SET discount = 0 WHERE discount IS NULL"
    );

    private final JdbcTemplate jdbcTemplate;

    private final OrderService orderService;

    public DatabaseUpgrade(JdbcTemplate jdbcTemplate, OrderService orderService) {
        this.jdbcTemplate = jdbcTemplate;
        this.orderService = orderService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void upgrade() {

        for (String sql : STATEMENTS) {
            try {
                jdbcTemplate.execute(sql);
            } catch (Exception e) {
                log.warn("Mise à jour DB ignorée [{}] : {}", sql, e.getMessage());
            }
        }

        try {
            orderService.migrateLegacyOrders();
        } catch (Exception e) {
            log.error("Migration des anciennes commandes impossible : {}", e.getMessage(), e);
        }
    }
}
