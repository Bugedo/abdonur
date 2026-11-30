-- Per-branch "out of stock" flags for individual products. Additive and idempotent.
-- A row means: this product is currently out of stock at this branch.

CREATE TABLE IF NOT EXISTS branch_out_of_stock (
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (branch_id, product_id)
);

CREATE INDEX IF NOT EXISTS branch_out_of_stock_product_idx ON branch_out_of_stock (product_id);

ALTER TABLE branch_out_of_stock ENABLE ROW LEVEL SECURITY;

-- Public read; writes only through the service role (no insert/update/delete policies).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'branch_out_of_stock' AND policyname = 'branch_out_of_stock_public_read'
  ) THEN
    CREATE POLICY branch_out_of_stock_public_read ON branch_out_of_stock FOR SELECT USING (true);
  END IF;
END $$;
