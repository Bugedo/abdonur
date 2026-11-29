import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseServer';
import { Branch, AdminOrderWithItems } from '@/types';
import { requireSuperAdmin } from '@/lib/adminSession';
import { logout } from '@/actions/auth';
import BranchOrdersPanel from '@/components/admin/BranchOrdersPanel';
import {
  getMergedPanelTitle,
  isNuevaCordobaMergedOperator,
  NUEVA_CORDOBA_SLUG,
} from '@/lib/adminOperationalScope';
import { getEffectiveBranchStatus, type BranchManualStatus } from '@/lib/branchOpenStatus';
import { normalizeOrderRelations, RawOrderRow } from '@/lib/relations';

// ── Helpers ──

async function getAllBranches(): Promise<Branch[]> {
  const { data } = await supabaseAdmin
    .from('branches')
    .select('*')
    .order('name', { ascending: true });
  return (data ?? []) as Branch[];
}

async function getAllOrders(): Promise<AdminOrderWithItems[]> {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, branches(name), order_items(*, products(name))')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching all orders:', error.message);
    return [];
  }
  return ((data ?? []) as unknown as RawOrderRow[]).map(normalizeOrderRelations);
}

// ── Page ──

export default async function SuperAdminPage() {
  await requireSuperAdmin();

  const [allOrders, allBranches] = await Promise.all([
    getAllOrders(),
    getAllBranches(),
  ]);

  const sanVicente = allBranches.find((b) => isNuevaCordobaMergedOperator(b.slug));
  const nuevaCordoba = allBranches.find((b) => b.slug === NUEVA_CORDOBA_SLUG);
  const visibleBranches = allBranches.filter((b) => b.slug !== NUEVA_CORDOBA_SLUG);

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
            Panel General <span className="text-brand-500">ABDONUR</span>
          </h1>
          <p className="text-sm text-stone-500">Todas las sucursales</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/admin/crear-pedido"
            className="rounded-lg border border-brand-600 bg-brand-900/30 px-3 py-2 text-xs font-semibold text-brand-300 hover:bg-brand-900/50"
          >
            + Crear pedido
          </Link>
          <Link
            href="/admin/admin/estadisticas"
            className="rounded-lg border border-brand-600 bg-brand-900/30 px-3 py-2 text-xs font-semibold text-brand-300 hover:bg-brand-900/50"
          >
            Ver estadísticas
          </Link>
        </div>
      </div>

      {/* Branch summary */}
      <div className="mt-8">
        <h2 className="text-lg font-bold text-white">Sucursales</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleBranches.map((branch) => {
            const isMergedCard =
              isNuevaCordobaMergedOperator(branch.slug) && sanVicente && nuevaCordoba;
            const branchOrders = isMergedCard
              ? allOrders.filter(
                  (o) => o.branch_id === sanVicente.id || o.branch_id === nuevaCordoba.id
                )
              : allOrders.filter((o) => o.branch_id === branch.id);
            const manual = branch as Branch & {
              manual_status?: BranchManualStatus | null;
              manual_status_until?: string | null;
            };
            const open = getEffectiveBranchStatus({
              opening_hours: branch.opening_hours,
              manual_status: manual.manual_status ?? 'auto',
              manual_status_until: manual.manual_status_until ?? null,
            });
            const newCount = branchOrders.filter((o) => o.status === 'new').length;
            return (
              <Link
                key={branch.id}
                href={`/admin/sucursal/${branch.slug}`}
                className="rounded-xl border border-surface-600 bg-surface-800 p-5 transition-all hover:border-brand-600"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-white">
                      {isMergedCard ? getMergedPanelTitle(branch.name) : branch.name}
                    </h3>
                    <p className="mt-1 text-xs text-stone-500">{branch.address}</p>
                  </div>
                  {newCount > 0 && (
                    <span className="inline-flex items-center rounded-full bg-yellow-900/40 px-2.5 py-0.5 text-xs font-bold text-yellow-400">
                      {newCount} nuevo{newCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-3 inline-block rounded-full border px-3 py-1 text-sm font-bold ${
                    open.isOpen
                      ? 'border-emerald-400 bg-emerald-900/40 text-emerald-200'
                      : 'border-red-400 bg-red-900/40 text-red-200'
                  }`}
                >
                  {open.isOpen ? '● Abierto' : '⏸ Cerrado'}
                  {open.source === 'manual' ? ' (a mano)' : ''}
                </p>
                <p className="mt-2 text-sm text-stone-300">
                  {branchOrders.length} pedido{branchOrders.length !== 1 ? 's' : ''} totales
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* All orders */}
      <div className="mt-8">
        <h2 className="text-lg font-bold text-white">Todos los pedidos</h2>
        <BranchOrdersPanel orders={allOrders} showBranchName />
      </div>
    </section>
  );
}
