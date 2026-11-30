'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabaseServer';
import { TESTING_MODE } from '@/lib/adminTestingMode';
import { getAdminSession } from '@/lib/adminSession';
import { canOperateOrderBranch } from '@/lib/adminOperationalScope';

/**
 * Marks a product as out of stock (inStock=false) or available again at a branch.
 * `branchIds` lets merged operators (San Vicente + Nueva Córdoba) apply it to all their branches.
 */
export async function setProductStock(input: {
  branchId: string;
  productId: string;
  inStock: boolean;
  branchIds?: string[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { branchId, productId, inStock } = input;
  const targetIds = [...new Set([branchId, ...(input.branchIds ?? [])])].filter(Boolean);

  if (!branchId || !productId || typeof inStock !== 'boolean') {
    return { ok: false, error: 'Datos inválidos.' };
  }

  if (!TESTING_MODE) {
    const session = await getAdminSession();
    if (!session) return { ok: false, error: 'No autorizado.' };
    if (session.role === 'branch_admin') {
      for (const id of targetIds) {
        if (!(await canOperateOrderBranch(session, id))) {
          return { ok: false, error: 'No podés modificar otra sucursal.' };
        }
      }
    }
  }

  const { data: branches, error: branchError } = await supabaseAdmin
    .from('branches')
    .select('id, slug')
    .in('id', targetIds);
  if (branchError || !branches || branches.length !== targetIds.length) {
    return { ok: false, error: 'Sucursal no encontrada.' };
  }

  const { data: product } = await supabaseAdmin.from('products').select('id').eq('id', productId).maybeSingle();
  if (!product) return { ok: false, error: 'Producto no encontrado.' };

  const result = inStock
    ? await supabaseAdmin
        .from('branch_out_of_stock')
        .delete()
        .eq('product_id', productId)
        .in('branch_id', targetIds)
    : await supabaseAdmin
        .from('branch_out_of_stock')
        .upsert(
          targetIds.map((id) => ({ branch_id: id, product_id: productId })),
          { onConflict: 'branch_id,product_id', ignoreDuplicates: true }
        );

  if (result.error) {
    console.error('Error updating product stock:', result.error.message);
    return { ok: false, error: 'No se pudo actualizar el stock.' };
  }

  for (const branch of branches) {
    revalidatePath(`/sucursal/${branch.slug}/menu`);
    revalidatePath(`/sucursal/${branch.slug}/confirmar`);
  }
  revalidatePath('/admin');
  revalidatePath('/admin/sucursal/[id]', 'page');
  revalidatePath('/admin/sucursal/[id]/crear-pedido', 'page');
  return { ok: true };
}
