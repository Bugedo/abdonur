'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AdminOrderWithItems, OrderStatus } from '@/types';
import OrderStatusBadge from '@/components/admin/OrderStatusBadge';
import CancelOrderDialog from '@/components/admin/CancelOrderDialog';
import OrderTimer from '@/components/admin/OrderTimer';
import {
  formatDateTime,
  formatPrice,
  getPrimaryAction,
  mapsUrl,
  shortOrderCode,
} from '@/components/admin/orderUi';
import { canCancelOrder } from '@/lib/orderStatusWorkflow';

interface OrderCardProps {
  order: AdminOrderWithItems;
  showBranchName?: boolean;
  busy: boolean;
  error?: string;
  onAdvance: (order: AdminOrderWithItems, target: OrderStatus) => void;
  onCancelled: (order: AdminOrderWithItems) => void;
}

export default function OrderCard({
  order,
  showBranchName,
  busy,
  error,
  onAdvance,
  onCancelled,
}: OrderCardProps) {
  const isNew = order.status === 'new';
  const isFinished = order.status === 'completed' || order.status === 'cancelled';
  const isDelivery = order.delivery_method === 'delivery';
  const [showItems, setShowItems] = useState(!isFinished);
  const primary = getPrimaryAction(order.status, order.delivery_method);
  const items = order.order_items ?? [];
  const fee = Number(order.delivery_fee ?? 0);

  const border = isNew
    ? 'border-l-[10px] border-l-brand-400 border-y-brand-500/60 border-r-brand-500/60 bg-brand-900/30 admin-new-pulse'
    : order.status === 'confirmed'
      ? 'border-l-8 border-l-metallic-400 border-surface-500 bg-surface-800'
      : order.status === 'cancelled'
        ? 'border-l-8 border-l-red-500 border-surface-600 bg-surface-800'
        : order.status === 'completed'
          ? 'border-l-8 border-l-stone-500 border-surface-600 bg-surface-800'
          : 'border-l-8 border-l-emerald-500 border-surface-500 bg-surface-800';

  return (
    <article className={`rounded-2xl border p-4 ${border}`} aria-label={`Pedido ${shortOrderCode(order.id)}`}>
      {/* Top: code + total + timer */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl font-black leading-none text-white">{shortOrderCode(order.id)}</p>
          <p className="mt-1 truncate text-lg font-bold text-stone-100">{order.customer_name}</p>
          <p className="text-sm text-stone-300">
            {formatDateTime(order.created_at)}
            {showBranchName && order.branches?.name ? ` · ${order.branches.name}` : ''}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-3xl font-black leading-none text-metallic-300">{formatPrice(order.total_price)}</p>
          <div className="mt-2 flex justify-end">
            {!isFinished ? <OrderTimer createdAt={order.created_at} status={order.status} /> : <OrderStatusBadge status={order.status} />}
          </div>
        </div>
      </div>

      {/* Method + payment badges */}
      <div className="mt-3 flex flex-wrap gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-base font-extrabold ${
            isDelivery
              ? 'border-sky-400 bg-sky-900/50 text-sky-100'
              : 'border-violet-400 bg-violet-900/50 text-violet-100'
          }`}
        >
          <span aria-hidden>{isDelivery ? '🛵' : '🏪'}</span>
          {isDelivery ? 'Delivery' : 'Retiro'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-stone-400 bg-surface-700 px-3 py-1.5 text-base font-bold text-stone-100">
          <span aria-hidden>{order.payment_method === 'cash' ? '💵' : '🏦'}</span>
          {order.payment_method === 'cash' ? 'Efectivo' : 'Transferencia'}
        </span>
        {!isNew && !isFinished && <OrderStatusBadge status={order.status} />}
      </div>

      {/* Address: explicit "can you reach it?" check for new deliveries */}
      {isDelivery && order.address && (
        <div
          className={`mt-3 rounded-xl border-2 p-3 ${
            isNew ? 'border-metallic-400 bg-metallic-400/10' : 'border-surface-500 bg-surface-900/60'
          }`}
        >
          {isNew && (
            <p className="text-base font-extrabold text-metallic-200">¿Llegás a esta dirección?</p>
          )}
          <p className="mt-0.5 text-lg font-bold leading-snug text-white">{order.address}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={mapsUrl(order.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-lg border border-sky-400 bg-sky-900/40 px-3 text-base font-bold text-sky-100 active:scale-95"
            >
              <span aria-hidden>📍</span> Ver en mapa
            </a>
            {order.delivery_distance_km != null && (
              <span className="text-base text-stone-200">
                ~{Number(order.delivery_distance_km).toFixed(1)} km
                {fee > 0 && ` · envío ${formatPrice(fee)}`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Notes */}
      {order.notes && order.status !== 'cancelled' && (
        <p className="mt-3 rounded-xl border border-amber-400 bg-amber-900/40 px-3 py-2 text-base font-semibold text-amber-100">
          <span aria-hidden>📝 </span>
          <span className="sr-only">Nota: </span>
          {order.notes}
        </p>
      )}

      {/* Items */}
      <div className="mt-3">
        {isFinished && (
          <button
            type="button"
            onClick={() => setShowItems((v) => !v)}
            aria-expanded={showItems}
            className="min-h-11 touch-manipulation text-base font-bold text-metallic-300 underline-offset-2 hover:underline"
          >
            {showItems ? 'Ocultar detalle' : `Ver detalle (${items.length})`}
          </button>
        )}
        {showItems && (
          <ul className="space-y-1.5 rounded-xl bg-surface-900/60 p-3">
            {items.length === 0 && <li className="text-base text-stone-300">Sin ítems cargados.</li>}
            {items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-3 text-lg">
                <span className="text-stone-50">
                  <span className="mr-2 font-black text-metallic-300">{item.quantity}×</span>
                  {item.products?.name ?? 'Producto'}
                </span>
                <span className="shrink-0 text-base text-stone-300">
                  {formatPrice(item.unit_price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {order.status === 'cancelled' && (
        <p className="mt-3 rounded-xl border border-red-400 bg-red-900/40 px-3 py-2 text-base text-red-100">
          <span className="font-extrabold">Cancelado</span>
          {order.cancelled_at && ` · ${formatDateTime(order.cancelled_at)}`}
          {order.cancellation_reason && <span className="mt-0.5 block">{order.cancellation_reason}</span>}
        </p>
      )}

      {/* Actions */}
      {(primary || canCancelOrder(order.status)) && (
        <div className="mt-4 space-y-3">
          {primary && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAdvance(order, primary.target)}
              className={`min-h-14 w-full touch-manipulation rounded-xl px-4 text-xl font-black transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${primary.classes}`}
            >
              {busy ? 'Actualizando…' : primary.label}
            </button>
          )}
          {canCancelOrder(order.status) && (
            <div className={isNew ? 'pt-1' : ''}>
              <CancelOrderDialog
                orderId={order.id}
                currentStatus={order.status}
                disabled={busy}
                buttonLabel={isNew ? 'Rechazar pedido' : 'Cancelar pedido'}
                dialogTitle={isNew ? 'Rechazar pedido' : 'Cancelar pedido'}
                onSuccess={() => onCancelled(order)}
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-base font-semibold text-red-300">
          {error}
        </p>
      )}

      <div className="mt-3 text-right">
        <Link
          href={`/admin/pedido/${order.id}`}
          className="inline-flex min-h-11 items-center text-base font-semibold text-stone-300 underline underline-offset-2 hover:text-white"
        >
          Ver ficha completa →
        </Link>
      </div>
    </article>
  );
}
