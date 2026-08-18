import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseServer';
import { AdminOrderWithItems } from '@/types';
import { requireAdminSession } from '@/lib/adminSession';
import { logout } from '@/actions/auth';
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

  return (
    <section className="py-4">
      {/* Back link */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-brand-400"
        >
          ← Volver al panel
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-lg border border-surface-500 px-3 py-1 text-xs font-semibold text-stone-300 hover:bg-surface-700"
          >
            Cerrar sesión
          </button>
        </form>
      </div>

      {/* Header */}
      <div className="mt-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            <span className="text-brand-500">{branchPanelTitle}</span>
          </h1>
          <p className="text-sm text-stone-500">Panel de administración</p>
        </div>
        <Link
          href={`/admin/sucursal/${branch.slug}/estadisticas`}
          className="rounded-lg border border-brand-600 bg-brand-900/30 px-3 py-2 text-xs font-semibold text-brand-300 hover:bg-brand-900/50"
        >
          Ver estadísticas
        </Link>
      </div>

      {/* Order list */}
      <div className="mt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-white">Pedidos</h2>
          <Link
            href={`/admin/sucursal/${branch.slug}/crear-pedido`}
            className="inline-flex items-center justify-center rounded-lg border border-brand-600 bg-brand-900/30 px-4 py-2 text-sm font-semibold text-brand-300 hover:bg-brand-900/50"
          >
            + Crear pedido manual
          </Link>
        </div>
        <BranchOrdersPanel orders={orders} showBranchName={showOrderBranchName} />
      </div>
    </section>
  );
}
