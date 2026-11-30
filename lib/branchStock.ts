import { supabaseAdmin } from '@/lib/supabaseServer';
import type { OutOfStockProduct } from '@/lib/branchStockRules';

export type { OutOfStockProduct };

/** Products currently flagged out of stock in any of the given branches. */
export async function getOutOfStockProducts(branchIds: string[]): Promise<OutOfStockProduct[]> {
  if (branchIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('branch_out_of_stock')
    .select('product_id, products(name)')
    .in('branch_id', branchIds);

  if (error || !data) {
    if (error) console.error('Error fetching out-of-stock products:', error.message);
    return [];
  }

  const byId = new Map<string, OutOfStockProduct>();
  for (const row of data as unknown as Array<{ product_id: string; products: { name: string } | { name: string }[] | null }>) {
    const rel = Array.isArray(row.products) ? row.products[0] : row.products;
    byId.set(row.product_id, { id: row.product_id, name: rel?.name ?? '' });
  }
  return [...byId.values()];
}

export async function getOutOfStockProductIds(branchIds: string[]): Promise<string[]> {
  return (await getOutOfStockProducts(branchIds)).map((p) => p.id);
}

/** Out-of-stock product ids keyed by branch id (for the admin order form's branch selector). */
export async function getOutOfStockByBranch(branchIds: string[]): Promise<Record<string, string[]>> {
  const result: Record<string, string[]> = {};
  if (branchIds.length === 0) return result;
  const { data, error } = await supabaseAdmin
    .from('branch_out_of_stock')
    .select('branch_id, product_id')
    .in('branch_id', branchIds);
  if (error || !data) return result;
  for (const row of data) (result[row.branch_id] ??= []).push(row.product_id);
  return result;
}
