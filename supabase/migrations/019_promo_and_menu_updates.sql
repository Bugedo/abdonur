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
