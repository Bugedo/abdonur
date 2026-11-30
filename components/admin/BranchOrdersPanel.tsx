'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AdminOrderWithItems, OrderStatus } from '@/types';
import type { BranchManualStatus } from '@/lib/branchOpenStatus';
import { updateOrderStatus } from '@/actions/updateOrderStatus';
import { logout } from '@/actions/auth';
import OrderCard from '@/components/admin/OrderCard';
import BranchStatusControl from '@/components/admin/BranchStatusControl';
import BottomSheet from '@/components/admin/BottomSheet';
import ProductStockList, { type StockProduct } from '@/components/admin/ProductStockList';
import { setProductStock } from '@/actions/setProductStock';
import { useOrderAlerts } from '@/components/admin/useOrderAlerts';
import { useNow } from '@/components/admin/useNow';

type TabKey = 'new' | 'active' | 'dispatch' | 'history';

const TAB_STORAGE_KEY = 'abdonur-admin-tab';
const POLL_MS = 5000;
const STALE_MS = 20000;
const HISTORY_PAGE = 30;

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'new', label: 'Nuevos', icon: '🔔' },
  { key: 'active', label: 'En curso', icon: '🍳' },
  { key: 'dispatch', label: 'Listos / En camino', icon: '🛵' },
  { key: 'history', label: 'Historial', icon: '🧾' },
];

const EMPTY: Record<TabKey, string> = {
  new: 'No hay pedidos nuevos. Cuando entre uno, suena y aparece acá.',
  active: 'No hay pedidos en curso.',
  dispatch: 'No hay pedidos listos ni en camino.',
  history: 'Todavía no hay pedidos en el historial.',
};

function tabOf(status: OrderStatus): TabKey {
  if (status === 'new') return 'new';
  if (status === 'confirmed') return 'active';
  if (status === 'on_the_way' || status === 'ready') return 'dispatch';
  return 'history';
}

export interface BranchPanelStatus {
  branchIds: string[];
  openingHours: string;
  manualStatus?: BranchManualStatus | null;
  manualUntil?: string | null;
}

export interface BranchPanelStock {
  branchId: string;
  branchIds: string[];
  products: StockProduct[];
  outOfStockIds: string[];
}

interface BranchOrdersPanelProps {
  orders: AdminOrderWithItems[];
  showBranchName?: boolean;
  /** 'app' = full-screen seller app (branch panel). 'embedded' = plain list (super admin overview). */
  variant?: 'app' | 'embedded';
  title?: string;
  status?: BranchPanelStatus;
  stock?: BranchPanelStock;
  links?: { create: string; stats: string; back?: string };
}

export default function BranchOrdersPanel({
  orders,
  showBranchName = false,
  variant = 'embedded',
  title = 'Pedidos',
  status,
  stock,
  links,
}: BranchOrdersPanelProps) {
  const isApp = variant === 'app';
  const router = useRouter();
  const nowMs = useNow();
  const [tab, setTab] = useState<TabKey>('new');
  const [overrides, setOverrides] = useState<Record<string, { status: OrderStatus; base: OrderStatus }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [historyLimit, setHistoryLimit] = useState(HISTORY_PAGE);
  const [moreOpen, setMoreOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  // Optimistic stock overrides: productId -> out of stock?
  const [stockOverrides, setStockOverrides] = useState<Record<string, boolean>>({});
  const [stockPending, setStockPending] = useState<string[]>([]);
  const [stockError, setStockError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(() => Date.now());
  const [online, setOnline] = useState(true);

  // Restore the last tab (client only, tolerant of blocked storage).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(TAB_STORAGE_KEY);
      if (saved && TABS.some((t) => t.key === saved)) setTab(saved as TabKey);
    } catch {
      /* ignore */
    }
  }, []);

  const selectTab = useCallback((next: TabKey) => {
    setTab(next);
    try {
      localStorage.setItem(TAB_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  // Polling + freshness tracking.
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    const onOnline = () => {
      setOnline(true);
      router.refresh();
    };
    const onOffline = () => setOnline(false);
    setOnline(navigator.onLine);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [router]);

  // Every successful refresh hands us a fresh props array.
  useEffect(() => {
    setLastUpdated(Date.now());
    setOverrides((prev) => {
      const next: Record<string, { status: OrderStatus; base: OrderStatus }> = {};
      for (const [id, ov] of Object.entries(prev)) {
        const server = orders.find((o) => o.id === id);
        // Keep only while the server still shows the state we started from.
        if (server && server.status === ov.base) next[id] = ov;
      }
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [orders]);

  // Drop overrides once the server state caught up with them.
  useEffect(() => {
    if (!stock) return;
    const serverOut = new Set(stock.outOfStockIds);
    setStockOverrides((prev) => {
      const next: Record<string, boolean> = {};
      for (const [id, out] of Object.entries(prev)) {
        if (serverOut.has(id) !== out) next[id] = out;
      }
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [stock]);

  const isProductOut = useCallback(
    (productId: string) => stockOverrides[productId] ?? (stock?.outOfStockIds.includes(productId) ?? false),
    [stockOverrides, stock]
  );
  const outOfStockCount = stock ? stock.products.filter((p) => isProductOut(p.id)).length : 0;

  async function onToggleStock(productId: string, inStock: boolean) {
    if (!stock) return;
    setStockError(null);
    setStockPending((p) => [...p, productId]);
    setStockOverrides((p) => ({ ...p, [productId]: !inStock }));
    const result = await setProductStock({
      branchId: stock.branchId,
      branchIds: stock.branchIds,
      productId,
      inStock,
    }).catch(() => ({ ok: false as const, error: 'No se pudo actualizar el stock.' }));
    setStockPending((p) => p.filter((id) => id !== productId));
    if (!result.ok) {
      // Roll back the optimistic change.
      setStockOverrides((p) => {
        const rest = { ...p };
        delete rest[productId];
        return rest;
      });
      setStockError(result.error);
    } else {
      router.refresh();
    }
  }

  const effective = useMemo(
    () => orders.map((o) => (overrides[o.id] ? { ...o, status: overrides[o.id].status } : o)),
    [orders, overrides]
  );

  const grouped = useMemo(() => {
    const g: Record<TabKey, AdminOrderWithItems[]> = { new: [], active: [], dispatch: [], history: [] };
    for (const o of effective) g[tabOf(o.status)].push(o);
    const byAge = (a: AdminOrderWithItems, b: AdminOrderWithItems) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    g.new.sort(byAge);
    g.active.sort(byAge);
    g.dispatch.sort(byAge);
    g.history.sort((a, b) => byAge(b, a));
    return g;
  }, [effective]);

  const alerts = useOrderAlerts({
    enabled: isApp,
    pendingOrders: grouped.new,
  });

  async function onAdvance(order: AdminOrderWithItems, target: OrderStatus) {
    setBusyId(order.id);
    setErrors((p) => ({ ...p, [order.id]: '' }));
    const result = await updateOrderStatus(order.id, target);
    if (!result.success) {
      setErrors((p) => ({ ...p, [order.id]: result.error ?? 'No se pudo actualizar el pedido.' }));
    } else {
      setOverrides((p) => ({ ...p, [order.id]: { status: target, base: order.status } }));
      router.refresh();
    }
    setBusyId(null);
  }

  function onCancelled(order: AdminOrderWithItems) {
    setOverrides((p) => ({ ...p, [order.id]: { status: 'cancelled', base: order.status } }));
    router.refresh();
  }

  const newCount = grouped.new.length;
  const stale = !online || (nowMs > 0 && nowMs - lastUpdated > STALE_MS);
  const secondsAgo = nowMs > 0 ? Math.max(0, Math.round((nowMs - lastUpdated) / 1000)) : 0;

  const list = tab === 'history' ? grouped.history.slice(0, historyLimit) : grouped[tab];

  const tabBar = (
    <nav
      aria-label="Secciones de pedidos"
      className={
        isApp
          ? 'shrink-0 border-t border-surface-500 bg-surface-900 pb-[env(safe-area-inset-bottom)]'
          : 'sticky top-0 z-10 rounded-xl border border-surface-500 bg-surface-900'
      }
    >
      <ul className={`grid ${isApp ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {TABS.map((t) => {
          const active = tab === t.key;
          const count = grouped[t.key].length;
          return (
            <li key={t.key}>
              <button
                type="button"
                onClick={() => selectTab(t.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-16 w-full touch-manipulation flex-col items-center justify-center gap-0.5 px-0.5 text-center transition active:scale-95 ${
                  active ? 'text-metallic-300' : 'text-stone-300'
                }`}
              >
                {active && <span aria-hidden className="absolute inset-x-3 top-0 h-1 rounded-b bg-metallic-400" />}
                <span aria-hidden className="relative text-2xl leading-none">
                  {t.icon}
                  {t.key === 'new' && newCount > 0 && (
                    <span className="absolute -right-3 -top-2 min-w-6 rounded-full bg-red-600 px-1.5 text-center text-sm font-black leading-6 text-white ring-2 ring-surface-900">
                      {newCount}
                    </span>
                  )}
                </span>
                <span className="text-[13px] font-bold leading-tight">{t.label}</span>
                {t.key !== 'new' && t.key !== 'history' && count > 0 && (
                  <span className="sr-only">{count} pedidos</span>
                )}
                {t.key === 'new' && newCount > 0 && <span className="sr-only">{newCount} sin atender</span>}
              </button>
            </li>
          );
        })}
        {isApp && (
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="flex min-h-16 w-full touch-manipulation flex-col items-center justify-center gap-0.5 px-0.5 text-stone-300 transition active:scale-95"
            >
              <span aria-hidden className="text-2xl leading-none">☰</span>
              <span className="text-[13px] font-bold leading-tight">Más</span>
            </button>
          </li>
        )}
      </ul>
    </nav>
  );

  const listBody = (
    <div className="space-y-4">
      {tab !== 'new' && newCount > 0 && (
        <button
          type="button"
          onClick={() => selectTab('new')}
          className="min-h-14 w-full touch-manipulation rounded-xl border-2 border-red-300 bg-red-700 px-4 text-lg font-black text-white active:scale-95"
        >
          🔔 {newCount} pedido{newCount > 1 ? 's' : ''} nuevo{newCount > 1 ? 's' : ''} sin atender · Ver
        </button>
      )}

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-surface-500 bg-surface-800 p-8 text-center text-lg text-stone-300">
          <p>{EMPTY[tab]}</p>
          {isApp && tab === 'new' && links?.create && (
            <Link
              href={links.create}
              className="mt-4 inline-flex min-h-12 items-center rounded-xl border border-metallic-400 px-4 text-base font-bold text-metallic-300"
            >
              + Crear pedido manual
            </Link>
          )}
        </div>
      ) : (
        list.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            showBranchName={showBranchName}
            busy={busyId === order.id}
            error={errors[order.id]}
            onAdvance={onAdvance}
            onCancelled={onCancelled}
          />
        ))
      )}

      {tab === 'history' && grouped.history.length > historyLimit && (
        <button
          type="button"
          onClick={() => setHistoryLimit((n) => n + HISTORY_PAGE)}
          className="min-h-12 w-full touch-manipulation rounded-xl border border-surface-500 text-base font-bold text-stone-100 active:scale-95"
        >
          Ver más ({grouped.history.length - historyLimit} restantes)
        </button>
      )}
    </div>
  );

  if (!isApp) {
    return (
      <div className="mt-4 space-y-4">
        {tabBar}
        {listBody}
      </div>
    );
  }

  const showOverlay = !alerts.dismissed;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-surface-950 text-stone-100">
      {/* Screen-reader announcement for incoming orders */}
      <div aria-live="assertive" role="status" className="sr-only">
        {alerts.announcement}
      </div>

      <header className="shrink-0 border-b border-surface-500 bg-surface-900 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-xl font-black text-white">{title}</h1>
          <p
            className={`shrink-0 text-sm font-bold ${stale ? 'text-red-300' : 'text-emerald-300'}`}
            role="status"
          >
            <span aria-hidden>{stale ? '⚠ ' : '● '}</span>
            {stale
              ? online
                ? `Sin actualizar hace ${secondsAgo} s`
                : 'Sin conexión'
              : `En vivo · hace ${secondsAgo} s`}
          </p>
        </div>
        {stock && outOfStockCount > 0 && (
          <button
            type="button"
            onClick={() => setStockOpen(true)}
            className="mt-2 flex min-h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-xl border border-red-400 bg-red-900/40 px-3 text-sm font-bold text-red-100 active:scale-95"
          >
            <span aria-hidden>⚠</span>
            {outOfStockCount} producto{outOfStockCount > 1 ? 's' : ''} sin stock · Ver
          </button>
        )}
        <div className="mt-2 flex items-stretch gap-2">
          {status && (
            <BranchStatusControl
              branchIds={status.branchIds}
              openingHours={status.openingHours}
              manualStatus={status.manualStatus}
              manualUntil={status.manualUntil}
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (!alerts.started) void alerts.start();
              else if (alerts.muted) alerts.unmute();
              else alerts.mute();
            }}
            aria-pressed={alerts.started && !alerts.muted}
            className={`flex min-h-14 w-20 shrink-0 touch-manipulation flex-col items-center justify-center self-start rounded-xl border-2 px-1 text-center text-xs font-bold transition active:scale-95 ${
              alerts.started && !alerts.muted
                ? 'border-emerald-400 bg-emerald-900/40 text-emerald-100'
                : 'border-amber-400 bg-amber-900/40 text-amber-100'
            }`}
          >
            <span aria-hidden className="text-xl leading-none">
              {alerts.started && !alerts.muted ? '🔊' : '🔇'}
            </span>
            {!alerts.started ? 'Activar sonido' : alerts.muted ? 'Silenciado 5 min' : 'Sonido ON'}
          </button>
        </div>
      </header>

      {alerts.ringing && (
        <button
          type="button"
          onClick={alerts.mute}
          className="shrink-0 touch-manipulation bg-brand-500 px-4 py-2 text-base font-extrabold text-white"
        >
          🔔 Sonando: {newCount} pedido{newCount > 1 ? 's' : ''} sin atender · Silenciar 5 min
        </button>
      )}

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="mx-auto w-full max-w-2xl">{listBody}</div>
      </main>

      {tabBar}

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Más opciones">
        <div className="space-y-2">
          {links?.create && (
            <Link
              href={links.create}
              className="flex min-h-14 items-center rounded-xl border border-surface-500 bg-surface-700 px-4 text-lg font-bold text-white"
            >
              ➕ Crear pedido
            </Link>
          )}
          {stock && (
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setStockOpen(true);
              }}
              className="flex min-h-14 w-full touch-manipulation items-center justify-between rounded-xl border border-surface-500 bg-surface-700 px-4 text-left text-lg font-bold text-white"
            >
              <span>📦 Stock de productos</span>
              {outOfStockCount > 0 && (
                <span className="rounded-full bg-red-600 px-2 text-sm font-black text-white">{outOfStockCount}</span>
              )}
            </button>
          )}
          {links?.stats && (
            <Link
              href={links.stats}
              className="flex min-h-14 items-center rounded-xl border border-surface-500 bg-surface-700 px-4 text-lg font-bold text-white"
            >
              📊 Estadísticas
            </Link>
          )}
          {links?.back && (
            <Link
              href={links.back}
              className="flex min-h-14 items-center rounded-xl border border-surface-500 bg-surface-700 px-4 text-lg font-bold text-white"
            >
              ← Volver al panel general
            </Link>
          )}
          <form action={logout}>
            <button
              type="submit"
              className="flex min-h-14 w-full touch-manipulation items-center rounded-xl border border-red-500 px-4 text-lg font-bold text-red-300"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </BottomSheet>

      {stock && (
        <BottomSheet open={stockOpen} onClose={() => setStockOpen(false)} title="Stock de productos">
          <ProductStockList
            products={stock.products}
            isOut={isProductOut}
            onToggle={onToggleStock}
            pendingIds={stockPending}
            error={stockError}
          />
        </BottomSheet>
      )}

      {showOverlay && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-surface-950 px-6 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-metallic-300">Abdonur</p>
          <h2 className="text-3xl font-black text-white">{title}</h2>
          <p className="max-w-sm text-lg text-stone-200">
            Tocá para empezar. Vas a escuchar una alarma cuando entre un pedido y la pantalla se
            mantiene encendida.
          </p>
          <button
            type="button"
            onClick={() => void alerts.start()}
            className="min-h-16 w-full max-w-sm touch-manipulation rounded-2xl bg-emerald-600 px-6 text-2xl font-black text-white transition active:scale-95 hover:bg-emerald-500"
          >
            Iniciar turno
          </button>
          <button
            type="button"
            onClick={alerts.dismiss}
            className="min-h-12 touch-manipulation px-4 text-base font-semibold text-stone-300 underline underline-offset-2"
          >
            Entrar sin sonido
          </button>
        </div>
      )}
    </div>
  );
}
