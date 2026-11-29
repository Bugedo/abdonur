'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabaseServer';
import { TESTING_MODE } from '@/lib/adminTestingMode';
import { getAdminSession } from '@/lib/adminSession';
import { canOperateOrderBranch } from '@/lib/adminOperationalScope';
import type { BranchManualStatus } from '@/lib/branchOpenStatus';

export async function setBranchStoreStatus(input: {
  branchId: string;
  status: BranchManualStatus;
  untilIso: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { branchId, status, untilIso } = input;

  if (status !== 'auto' && status !== 'open' && status !== 'closed') {
    return { ok: false, error: 'Estado inválido.' };
  }

  let until: string | null = null;
  if (status !== 'auto' && untilIso) {
    const parsed = new Date(untilIso);
    if (Number.isNaN(parsed.getTime())) return { ok: false, error: 'Fecha de vuelta inválida.' };
    if (parsed.getTime() <= Date.now()) return { ok: false, error: 'La hora de vuelta ya pasó.' };
    until = parsed.toISOString();
  }

  if (!TESTING_MODE) {
    const session = await getAdminSession();
    if (!session) return { ok: false, error: 'No autorizado.' };
    if (session.role === 'branch_admin') {
      const allowed = await canOperateOrderBranch(session, branchId);
      if (!allowed) return { ok: false, error: 'No podés modificar otra sucursal.' };
    }
  }

  const { data: branch, error } = await supabaseAdmin
    .from('branches')
    .update({ manual_status: status, manual_status_until: status === 'auto' ? null : until })
    .eq('id', branchId)
    .select('slug')
    .single();

  if (error || !branch) return { ok: false, error: 'No se pudo actualizar el estado del local.' };

  revalidatePath('/');
  revalidatePath(`/sucursal/${branch.slug}`);
  revalidatePath(`/sucursal/${branch.slug}/menu`);
  revalidatePath(`/sucursal/${branch.slug}/confirmar`);
  revalidatePath('/admin');
  revalidatePath('/admin/sucursal/[id]', 'page');
  return { ok: true };
}
