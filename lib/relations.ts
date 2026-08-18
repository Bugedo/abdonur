import type { AdminOrderWithItems } from '@/types';

/**
 * Supabase/PostgREST can return a joined to-one relation as either a single
 * object or a one-element array depending on how it infers the FK cardinality.
 * Normalize to a single object so callers don't have to guess.
 */
export function firstRelation<T>(value: T | T[] | null | undefined): T | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

type RawRelation<T> = T | T[] | null | undefined;

export type RawOrderRow = Omit<AdminOrderWithItems, 'branches' | 'order_items'> & {
  branches?: RawRelation<{ name: string }>;
  order_items?: (Omit<NonNullable<AdminOrderWithItems['order_items']>[number], 'products'> & {
    products?: RawRelation<{ name: string }>;
  })[];
};

export function normalizeOrderRelations(order: RawOrderRow): AdminOrderWithItems {
  return {
    ...order,
    branches: firstRelation(order.branches),
    order_items: (order.order_items ?? []).map((item) => ({
      ...item,
      products: firstRelation(item.products),
    })),
  };
}
