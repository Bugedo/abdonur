'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DeliveryMethod, OrderStatus } from '@/types';
import { updateOrderStatus } from '@/actions/updateOrderStatus';
import { canCancelOrder } from '@/lib/orderStatusWorkflow';
import CancelOrderDialog from '@/components/admin/CancelOrderDialog';
import { getPrimaryAction } from '@/components/admin/orderUi';

interface OrderActionsProps {
  orderId: string;
  currentStatus: OrderStatus;
  deliveryMethod: DeliveryMethod;
}

export default function OrderActions({ orderId, currentStatus, deliveryMethod }: OrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const primary = getPrimaryAction(currentStatus, deliveryMethod);
  const isNew = currentStatus === 'new';

  if (!primary && !canCancelOrder(currentStatus)) return null;

  async function handleAction(newStatus: OrderStatus) {
    setLoading(true);
    setError('');
    const result = await updateOrderStatus(orderId, newStatus);
    if (!result.success) {
      setError(result.error ?? 'Error al actualizar.');
      setLoading(false);
      return;
    }
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="sticky bottom-0 -mx-4 space-y-3 border-t border-surface-500 bg-surface-950/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
      {primary && (
        <button
          type="button"
          onClick={() => void handleAction(primary.target)}
          disabled={loading}
          className={`min-h-14 w-full touch-manipulation rounded-xl px-4 text-xl font-black transition active:scale-95 disabled:opacity-50 ${primary.classes}`}
        >
          {loading ? 'Actualizando…' : primary.label}
        </button>
      )}
      <CancelOrderDialog
        orderId={orderId}
        currentStatus={currentStatus}
        disabled={loading}
        buttonLabel={isNew ? 'Rechazar pedido' : 'Cancelar pedido'}
        dialogTitle={isNew ? 'Rechazar pedido' : 'Cancelar pedido'}
        onSuccess={() => router.refresh()}
      />
      {error && (
        <p role="alert" className="text-base font-semibold text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
