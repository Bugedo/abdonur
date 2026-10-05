import type { PaymentMethod, Product } from '../types/index.ts';
// @ts-expect-error Node's type-stripping test runner requires explicit TypeScript extensions.
import { getArgentinaNowParts } from './branchOpenStatus.ts';

type ProductAvailabilityFields = Pick<
  Product,
  'available_branch_slugs' | 'available_weekdays' | 'allowed_payment_methods'
>;

interface ProductAvailabilityContext {
  branchSlug: string;
  weekday: number;
  paymentMethod?: PaymentMethod;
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

  const paymentMethods = product.allowed_payment_methods;
  if (ctx.paymentMethod && paymentMethods?.length && !paymentMethods.includes(ctx.paymentMethod)) {
    return false;
  }

  return true;
}
