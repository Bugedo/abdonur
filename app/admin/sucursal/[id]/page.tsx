import { notFound, redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabaseServer';
import { AdminOrderWithItems } from '@/types';
import { requireAdminSession } from '@/lib/adminSession';
import type { BranchManualStatus } from '@/lib/branchOpenStatus';
import BranchOrdersPanel from '@/components/admin/BranchOrdersPanel';
import { getBranchByIdOrSlugAdmin } from '@/lib/branches';
import { normalizeOrderRelations, RawOrderRow } from '@/lib/relations';
import {
  canAccessMergedOperatorPanel,
  getMergedPanelTitle,
  getNuevaCordobaOperatorSlug,
  getOperationalBranchIdsForSession,
  isNuevaCordobaMergedOperator,
  NUEVA_CORDOBA_SLUG,
} from '@/lib/adminOperationalScope';

// ── Helpers ──

async function getBranchOrders(branchIds: string[]): Promise<AdminOrderWithItems[]> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, branches(name), order_items(*, products(name))')
    .in('branch_id', branchIds)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching orders:', error.message);
    return [];
  }
  return ((data ?? []) as unknown as RawOrderRow[]).map(normalizeOrderRelations);
}

// ── Page ──

export default async function BranchAdminPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminSession();
  const { id } = await params;

  const branch = await getBranchByIdOrSlugAdmin(id);
  if (!branch) notFound();
  if (branch.slug === NUEVA_CORDOBA_SLUG) {
    redirect(`/admin/sucursal/${getNuevaCordobaOperatorSlug()}`);
  }

  let branchIds = [branch.id];
  let branchPanelTitle = branch.name;
  let showOrderBranchName = false;

  if (isNuevaCordobaMergedOperator(branch.slug)) {
    const operationalIds = await getOperationalBranchIdsForSession({
      role: 'branch_admin',
      username: branch.name,
      branchId: branch.id,
      branchSlug: branch.slug,
    });
    branchIds = operationalIds;
    if (operationalIds.length > 1) {
      branchPanelTitle = getMergedPanelTitle(branch.name);
      showOrderBranchName = true;
    }
  }

  if (session.role === 'branch_admin' && !canAccessMergedOperatorPanel(session, branch.slug)) {
    notFound();
  }

  const orders = await getBranchOrders(branchIds);
  const manual = branch as typeof branch & {
    manual_status?: BranchManualStatus | null;
    manual_status_until?: string | null;
  };

  return (
    <BranchOrdersPanel
      variant="app"
      orders={orders}
      showBranchName={showOrderBranchName}
      title={branchPanelTitle}
      status={{
        branchIds,
        openingHours: branch.opening_hours,
        manualStatus: manual.manual_status ?? 'auto',
        manualUntil: manual.manual_status_until ?? null,
      }}
      links={{
        create: `/admin/sucursal/${branch.slug}/crear-pedido`,
        stats: `/admin/sucursal/${branch.slug}/estadisticas`,
        back: session.role === 'super_admin' ? '/admin/admin' : undefined,
      }}
    />
  );
}
