'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/components/cart/CartProvider';
import type { BranchManualStatus } from '@/lib/branchOpenStatus';
import { getOutOfStockCartMessage, type OutOfStockProduct } from '@/lib/branchStockRules';
import { useBranchStatus } from '@/components/ui/useBranchStatus';

interface CartSummaryProps {
  branchId: string;
  branchSlug: string;
  openingHours: string;
  manualStatus?: BranchManualStatus | null;
  manualStatusUntil?: string | null;
  outOfStock?: OutOfStockProduct[];
}

export default function CartSummary({ branchSlug, openingHours, manualStatus, manualStatusUntil, outOfStock = [] }: CartSummaryProps) {
  const { items, totalItems, totalPrice, isMinimumMet, removeLineItem, notice } = useCart();
  const [showItems, setShowItems] = useState(false);
  const branchStatus = useBranchStatus({ openingHours, manualStatus, manualStatusUntil });

  if (items.length === 0) return null;

  const stockMessage = getOutOfStockCartMessage(items, outOfStock);

  const formattedTotal = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
  }).format(totalPrice);

  const isClosed = branchStatus?.isOpen === false;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-metallic-500/35 bg-surface-900/93 shadow-[0_-12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md">
      <div className="mx-auto max-w-2xl px-4 py-4">
        {stockMessage && (
          <p role="alert" className="mb-3 rounded-lg border border-red-700/60 bg-red-900/40 px-3 py-2 text-xs font-semibold text-red-100">
            {stockMessage}
          </p>
        )}
        {notice && (
          <p role="alert" className="mb-3 rounded-lg border border-amber-700/50 bg-amber-900/30 px-3 py-2 text-xs font-semibold text-amber-100">
            {notice}
          </p>
        )}
        {isClosed && (
          <p className="mb-3 text-xs text-amber-200">
            {branchStatus?.source === 'manual' ? 'Cerrado momentáneamente' : 'Local cerrado'} — podés armar el pedido; el envío por WhatsApp estará disponible al abrir.
          </p>
        )}

        <button
          type="button"
          onClick={() => setShowItems((prev) => !prev)}
          className="mb-3 text-xs font-semibold text-metallic-400 transition-colors duration-200 hover:text-metallic-300 hover:underline"
        >
          {showItems ? 'Ocultar carrito' : 'Ver carrito'}
        </button>

        <div
          className={`grid overflow-hidden transition-all duration-300 ease-in-out motion-reduce:duration-150 ${
            showItems
              ? 'mb-3 grid-rows-[1fr] opacity-100'
              : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="min-h-0">
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-metallic-500/25 bg-surface-950/65 p-2 shadow-inner shadow-black/25 ring-1 ring-inset ring-metallic-400/[0.06] backdrop-blur-sm">
              {items.map((item) => (
                <div key={item.cartKey ?? item.product.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate text-stone-300">
                    {item.quantity}x {item.displayName ?? item.product.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLineItem({ productId: item.product.id, cartKey: item.cartKey })}
                    className="rounded-md border border-red-700/70 px-2 py-1 text-[11px] font-semibold text-red-300 transition-[transform,colors] duration-150 hover:bg-red-900/30 active:scale-95 motion-reduce:active:scale-100"
                  >
                    Eliminar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
        {/* Cart info */}
        <div>
          <p className="text-sm font-medium text-stone-400">
            {totalItems} {totalItems === 1 ? 'producto' : 'productos'}
          </p>
          <p className="text-xl font-extrabold text-white">{formattedTotal}</p>
        </div>

        {/* Confirm button — still navigates when closed so customer can prepare the form */}
        {isMinimumMet ? (
          <Link
            href={`/sucursal/${branchSlug}/confirmar`}
            className="rounded-xl bg-whatsapp px-6 py-3 text-base font-bold text-white transition-[transform,colors] duration-200 ease-out hover:bg-whatsapp-dark active:scale-[0.98] motion-reduce:active:scale-100"
          >
            {isClosed ? 'Ver pedido →' : 'Confirmar pedido →'}
          </Link>
        ) : (
          <button
            disabled
            className="cursor-not-allowed rounded-xl bg-surface-600 px-6 py-3 text-base font-bold text-stone-500"
          >
            Agregá productos
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
