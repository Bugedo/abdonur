-- Abdonur v3.0: pegar entero en Supabase > SQL Editor (proyecto abdonur) y Run. Idempotente.
BEGIN;
-- Product availability rules and current menu updates.
-- NULL availability columns mean the product is available without that restriction.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS available_branch_slugs TEXT[];

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS available_weekdays SMALLINT[];

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS allowed_payment_methods TEXT[];

UPDATE products
SET price = 10000
WHERE name = 'Niños Envueltos - Porción';

UPDATE products
SET description = '2 empanadas, 4 niños envueltos, 2 porc de quebbe, 1 porc puré de garbanzos, 1 porc de aceitunas'
WHERE name = 'Picada (comen 2, pican 3)';

INSERT INTO products (
  name,
  description,
  price,
  category,
  image_url,
  is_active,
  available_branch_slugs,
  available_weekdays,
  allowed_payment_methods
)
SELECT
  'Docena promo 15000 solo efectivo',
  'Docena de empanadas a $15.000, solo efectivo, solo lunes en Alta Córdoba',
  15000,
  'empanadas',
  '/images/menu/empanadas/fatay-arabe.jpeg',
  true,
  '{alta-cordoba}',
  '{1}',
  '{cash}'
WHERE NOT EXISTS (
  SELECT 1 FROM products WHERE name = 'Docena promo 15000 solo efectivo'
);

-- Manual open/closed override per branch + promo metadata for products.
-- Additive and idempotent.

-- ── Branch manual status ──
ALTER TABLE branches
  ADD COLUMN IF NOT EXISTS manual_status TEXT NOT NULL DEFAULT 'auto';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'branches_manual_status_check'
  ) THEN
    ALTER TABLE branches
      ADD CONSTRAINT branches_manual_status_check
      CHECK (manual_status IN ('auto', 'open', 'closed'));
  END IF;
END $$;

-- When set and already in the past, the app treats the override as 'auto'.
ALTER TABLE branches
  ADD COLUMN IF NOT EXISTS manual_status_until TIMESTAMPTZ;

-- ── Product promo metadata ──
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS compare_at_price INTEGER;          -- struck-through "before" price

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS available_time_from TIME;          -- Argentina local time; NULL = all day

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS available_time_to TIME;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS is_promo BOOLEAN NOT NULL DEFAULT false;

UPDATE products
SET is_promo = true
WHERE name = 'Docena promo 15000 solo efectivo';

-- ── Promos ──
-- Weekday convention (same as 019): 0 = Sunday ... 6 = Saturday.
-- Promos are not stackable (max one promo, quantity 1, enforced by the app).
-- Normal prices: 1 docena de árabes = 22000, 2 docenas = 44000 (migration 009).

-- a) San Vicente, Wed-Sun, cash only
INSERT INTO products (name, description, price, compare_at_price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods)
SELECT 'Promo Docena de árabes', 'Docena de empanadas árabes (fatay)', 17000, 22000, 'empanadas',
       '/images/menu/empanadas/fatay-arabe.jpeg', true, true, '{san-vicente}', '{3,4,5,6,0}', '{cash}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Promo Docena de árabes');

-- b) San Vicente, Wed-Sun, cash only
INSERT INTO products (name, description, price, compare_at_price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods)
SELECT 'Promo 2 docenas de árabes', '2 docenas de empanadas árabes (fatay)', 30000, 44000, 'empanadas',
       '/images/menu/empanadas/fatay-arabe.jpeg', true, true, '{san-vicente}', '{3,4,5,6,0}', '{cash}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Promo 2 docenas de árabes');

-- c) Alta Córdoba, Mon-Fri, lunch only (11:30-15:00)
INSERT INTO products (name, description, price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, available_time_from, available_time_to)
SELECT 'Promo Lata de gaseosa + 2 empanadas árabes', '1 lata de gaseosa y 2 empanadas árabes (fatay)', 4000, 'empanadas',
       '/images/menu/empanadas/fatay-arabe.jpeg', true, true, '{alta-cordoba}', '{1,2,3,4,5}', '11:30', '15:00'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Promo Lata de gaseosa + 2 empanadas árabes');

-- d) Super promos. ASSUMPTION TO CONFIRM: all branches, every day, cash or transfer.
-- compare_at_price is NULL because the drinks do not exist as products to sum against.
INSERT INTO products (name, description, price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods)
SELECT 'Super Promo: docena + Coca-Cola 1,5 L', '1 docena de empanadas y 1 Coca-Cola de 1,5 L', 24000, 'empanadas',
       '/images/menu/combos/empanadas-docena.jpg', true, true, NULL, '{0,1,2,3,4,5,6}', '{cash,transfer}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Super Promo: docena + Coca-Cola 1,5 L');

-- ASSUMPTION TO CONFIRM: all branches, every day, cash or transfer.
INSERT INTO products (name, description, price, category, image_url, is_active, is_promo,
                      available_branch_slugs, available_weekdays, allowed_payment_methods)
SELECT 'Super Promo: docena + 2 latas Brahma', '1 docena de empanadas y 2 latas de Brahma', 24000, 'empanadas',
       '/images/menu/combos/empanadas-docena.jpg', true, true, NULL, '{0,1,2,3,4,5,6}', '{cash,transfer}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Super Promo: docena + 2 latas Brahma');
COMMIT;
