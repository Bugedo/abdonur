import type { DeliveryMethod, OrderStatus } from '../types/index.ts';

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['on_the_way', 'ready', 'cancelled'],
  // Staff can still cancel a mis-tapped or fallen-through delivery/pickup instead of
  // being stuck with only "completed" as an option.
  on_the_way: ['completed', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function getNextStatuses(currentStatus: OrderStatus): OrderStatus[] {
  return ORDER_STATUS_TRANSITIONS[currentStatus] ?? [];
}

/**
 * Next statuses filtered to the ones that make sense for how the order is being
 * fulfilled: "En camino" only applies to deliveries, "Preparado" only to pickups.
 */
export function getActionableStatuses(
  currentStatus: OrderStatus,
  deliveryMethod: DeliveryMethod
): OrderStatus[] {
  return getNextStatuses(currentStatus).filter((status) => {
    if (status === 'on_the_way') return deliveryMethod === 'delivery';
    if (status === 'ready') return deliveryMethod === 'pickup';
    return true;
  });
}

export function canTransitionStatus(from: OrderStatus, to: OrderStatus): boolean {
  return getNextStatuses(from).includes(to);
}

export function canCancelOrder(status: OrderStatus): boolean {
  return getNextStatuses(status).includes('cancelled');
}
