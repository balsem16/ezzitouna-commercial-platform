-- =========================================================
-- Migration "commandes" (décembre 2026)
-- =========================================================
-- Pas obligatoire : avec spring.jpa.hibernate.ddl-auto=update,
-- Hibernate ajoute ces colonnes tout seul au démarrage.
-- Ce script sert de documentation / pour une base gérée à la main.
-- Les anciennes commandes reçoivent une référence automatiquement
-- au démarrage du backend (OrderService.migrateLegacyOrders).
-- =========================================================

ALTER TABLE orders ADD COLUMN IF NOT EXISTS reference      VARCHAR(30) UNIQUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS ville          VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes          VARCHAR(1000);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at     TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS taken_at       TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal       DOUBLE PRECISION;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_fee   DOUBLE PRECISION;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN DEFAULT FALSE;

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_price   DOUBLE PRECISION;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS product_name VARCHAR(255);

-- Ajouts (2e version)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note   VARCHAR(2000);
