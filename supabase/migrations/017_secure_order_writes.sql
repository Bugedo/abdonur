-- Public INSERT policies on orders/order_items allowed anyone holding the anon
-- key (shipped in the browser bundle) to write directly to the Supabase REST
-- API with WITH CHECK (true) — arbitrary branch_id, total_price (including
-- negative), and status, entirely bypassing the app. Order creation always
-- goes through the service-role client in lib/orderCreation.ts, which is not
-- subject to RLS, so these policies served no legitimate purpose.
DROP POLICY IF EXISTS "orders_public_insert" ON orders;
DROP POLICY IF EXISTS "order_items_public_insert" ON order_items;

-- Defense in depth: reject negative amounts even if app-level validation is
-- ever bypassed or a future policy reopens direct writes.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_total_price_nonnegative;
ALTER TABLE orders ADD CONSTRAINT orders_total_price_nonnegative CHECK (total_price >= 0);

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_fee_nonnegative;
ALTER TABLE orders ADD CONSTRAINT orders_delivery_fee_nonnegative CHECK (delivery_fee IS NULL OR delivery_fee >= 0);

ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_unit_price_nonnegative;
ALTER TABLE order_items ADD CONSTRAINT order_items_unit_price_nonnegative CHECK (unit_price >= 0);

-- order_items.order_id already has an index (001); product_id didn't, and
-- "top products" / product-deletion-impact queries need it.
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
