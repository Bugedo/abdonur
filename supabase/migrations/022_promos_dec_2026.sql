-- Promo corrections requested by the client (30/11/2026). Additive and idempotent.
-- Weekday convention: 0 = Sunday ... 6 = Saturday. Every promo is cash only and árabes only.
-- Only Marqués and Alberdi open on Tuesday, so weekday 2 for "all branches" only reaches them.

-- ── Single-choice option on a product (e.g. which drink comes with the promo) ──
ALTER TABLE products ADD COLUMN IF NOT EXISTS option_label TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS option_choices TEXT[];

-- ── Monday, all branches: docena $17.000 (antes $22.000) y 2 docenas $30.000 (antes $44.000) ──
UPDATE products
SET available_branch_slugs = NULL, available_weekdays = '{1}', allowed_payment_methods = '{cash}',
    available_time_from = NULL, available_time_to = NULL, is_active = true, is_promo = true,
    name = 'Promo lunes: docena de árabes', compare_at_price = 22000
WHERE name IN ('Promo Docena de árabes', 'Promo lunes: docena de árabes');

UPDATE products
SET available_branch_slugs = NULL, available_weekdays = '{1}', allowed_payment_methods = '{cash}',
    available_time_from = NULL, available_time_to = NULL, is_active = true, is_promo = true,
    name = 'Promo lunes: 2 docenas de árabes', compare_at_price = 44000
WHERE name IN ('Promo 2 docenas de árabes', 'Promo lunes: 2 docenas de árabes');

-- ── Tue (Marqués/Alberdi), Wed, Thu, Sun, all branches: docena de 15 árabes al precio de 12 ──
INSERT INTO products (name, description, price, compare_at_price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods)
SELECT 'Promo docena de 15 árabes', '15 empanadas árabes (fatay) al precio de una docena', 22000, 30000, 'empanadas',
       '/images/menu/empanadas/fatay-arabe.jpeg', true, true, NULL, '{2,3,4,0}', '{cash}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Promo docena de 15 árabes');

-- ── Mon-Fri, lunch only (11:30-15:00), Alta Córdoba only: lata de gaseosa + 2 árabes $4.000 ──
UPDATE products
SET available_branch_slugs = '{alta-cordoba}', available_weekdays = '{1,2,3,4,5}', allowed_payment_methods = '{cash}',
    available_time_from = '11:30', available_time_to = '15:00', is_active = true, is_promo = true
WHERE name = 'Promo Lata de gaseosa + 2 empanadas árabes';

-- ── San Vicente only: docena de árabes + bebida a elección, $24.000 ──
INSERT INTO products (name, description, price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods,
                      option_label, option_choices)
SELECT 'Promo docena de árabes + bebida', '1 docena de empanadas árabes (fatay) y la bebida que elijas', 24000, 'empanadas',
       '/images/menu/combos/empanadas-docena.jpg', true, true, '{san-vicente}', '{0,1,2,3,4,5,6}', '{cash}',
       'Bebida', '{"2 latas de Brahma","Coca-Cola 1,5 L"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Promo docena de árabes + bebida');

-- ── Retired promos ──
UPDATE products SET is_active = false
WHERE name IN ('Super Promo: docena + Coca-Cola 1,5 L', 'Super Promo: docena + 2 latas Brahma',
               'Docena promo 15000 solo efectivo');
