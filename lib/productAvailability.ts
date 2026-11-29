import type { PaymentMethod, Product } from '../types/index.ts';
// @ts-expect-error Node's type-stripping test runner requires explicit TypeScript extensions.
import { getArgentinaNowParts, isWithinMinuteRange } from './branchOpenStatus.ts';

type ProductAvailabilityFields = Pick<
  Product,
  'available_branch_slugs' | 'available_weekdays' | 'allowed_payment_methods'
> &
  Partial<Pick<Product, 'available_time_from' | 'available_time_to'>>;

interface ProductAvailabilityContext {
  branchSlug: string;
  weekday: number;
  /** Minutes since midnight in Argentina time; time windows are ignored when omitted. */
  minutes?: number;
  paymentMethod?: PaymentMethod;
}

/** Returns minutes since midnight in Argentina time. */
export function getArgentinaMinutes(now: Date = new Date()): number {
  return getArgentinaNowParts(now).minutes;
}

function timeToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Returns the Argentina weekday for a date (0=Sunday through 6=Saturday). */
export function getArgentinaWeekday(now: Date = new Date()): number {
  return getArgentinaNowParts(now).day;
}

export function isProductAvailable(
  product: ProductAvailabilityFields,
  ctx: ProductAvailabilityContext
): boolean {
  const branches = product.available_branch_slugs;
  if (branches?.length && !branches.includes(ctx.branchSlug)) return false;

  const weekdays = product.available_weekdays;
  if (weekdays?.length && !weekdays.includes(ctx.weekday)) return false;

  const from = product.available_time_from ? timeToMinutes(product.available_time_from) : null;
  const to = product.available_time_to ? timeToMinutes(product.available_time_to) : null;
  if (from !== null && to !== null && ctx.minutes !== undefined && !isWithinMinuteRange(ctx.minutes, from, to)) {
    return false;
  }

  const paymentMethods = product.allowed_payment_methods;
  if (ctx.paymentMethod && paymentMethods?.length && !paymentMethods.includes(ctx.paymentMethod)) {
    return false;
  }

  return true;
}
