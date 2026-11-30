import type { DeliveryMethod, OrderStatus } from '@/types';
import { getActionableStatuses } from '@/lib/orderStatusWorkflow';

export function formatPrice(price: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
  }).format(price);
}

const TZ = 'America/Argentina/Buenos_Aires';

export function formatDateTime(date: string) {
  return new Date(date).toLocaleString('es-AR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    // 24 h avoids the "p. m." spacing that differs between Node and browsers (hydration mismatch).
    hour12: false,
  });
}

export function formatClock(date: Date | string) {
  return new Date(date).toLocaleTimeString('es-AR', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function shortOrderCode(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export function mapsUrl(address: string) {
  const query = /c[oó]rdoba/i.test(address) ? address : `${address}, Córdoba, Argentina`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface PrimaryAction {
  target: OrderStatus;
  label: string;
  classes: string;
}

const GREEN = 'bg-emerald-600 text-white hover:bg-emerald-500';
const GOLD = 'bg-metallic-400 text-surface-950 hover:brightness-110';
const NEUTRAL = 'bg-stone-200 text-surface-950 hover:bg-white';

/** The single next step for an order (never "cancelled"), or null when finished. */
export function getPrimaryAction(
  status: OrderStatus,
  deliveryMethod: DeliveryMethod
): PrimaryAction | null {
  const target = getActionableStatuses(status, deliveryMethod).find((s) => s !== 'cancelled');
  if (!target) return null;
  switch (target) {
    case 'confirmed':
      return { target, label: 'Confirmar pedido', classes: GREEN };
    case 'on_the_way':
      return { target, label: 'Salió en camino', classes: GOLD };
    case 'ready':
      return { target, label: 'Listo para retirar', classes: GOLD };
    case 'completed':
      return {
        target,
        label: deliveryMethod === 'delivery' ? 'Marcar entregado' : 'Marcar retirado',
        classes: NEUTRAL,
      };
    default:
      return null;
  }
}
