-- The "Árabes" empanada flavor was historically called Fatay (see 001/003's
-- 'FATAY - Árabes' seed name); restore that as the customer-facing name
-- instead of the generic "Árabes" adjective, which the display-label layer
-- in lib/empanadaMenu.ts also switched to. This raw rename matters because
-- the "Armá tu Docena" combo builder reads product.name directly, without
-- going through that display-label layer.
UPDATE products SET name = 'Fatay por Unidad', description = 'Empanada Fatay tradicional por unidad'
WHERE name = 'Árabe por Unidad';

UPDATE products SET name = '1 Docena de Fatay', description = 'Docena de empanadas Fatay'
WHERE name = '1 Docena de Árabes';

UPDATE products SET name = '1 Docena y Media de Fatay', description = 'Docena y media de empanadas Fatay'
WHERE name = '1 Docena y Media de Árabes';

-- Drop the "p 2" (party-of-2) qualifier from the picada name — no longer
-- needed to disambiguate from another size.
UPDATE products SET name = 'Picada (comen 2, pican 3)'
WHERE name = 'Picada p 2 (comen 2, pican 3)';
