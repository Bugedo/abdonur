export const PROMO_NOT_STACKABLE_MESSAGE =
  'Las promos no son acumulables: podés llevar una sola promo por pedido.';

interface PromoRuleLine {
  quantity: number;
  product: { is_promo?: boolean | null };
}

/** Returns an error message when the lines break the "one promo, quantity 1" rule. */
export function findPromoViolation(lines: PromoRuleLine[]): string | null {
  const promoLines = lines.filter((line) => line.product.is_promo);
  if (promoLines.length === 0) return null;
  const totalPromoUnits = promoLines.reduce((sum, line) => sum + line.quantity, 0);
  return promoLines.length > 1 || totalPromoUnits > 1 ? PROMO_NOT_STACKABLE_MESSAGE : null;
}

const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Formats weekdays (0=Sunday) as "Lun a Vie", "Mié a Dom", "Todos los días", etc. */
export function formatWeekdaysLabel(weekdays: number[] | null | undefined): string | null {
  if (!weekdays?.length) return null;
  // Week starts on Monday: 1..6 then 0.
  const order = [1, 2, 3, 4, 5, 6, 0];
  const present = order.filter((day) => weekdays.includes(day));
  if (present.length === 7) return 'Todos los días';
  const groups: number[][] = [];
  for (const day of present) {
    const last = groups[groups.length - 1];
    if (last && order.indexOf(day) === order.indexOf(last[last.length - 1]) + 1) last.push(day);
    else groups.push([day]);
  }
  return groups
    .map((g) =>
      g.length === 1
        ? WEEKDAY_SHORT[g[0]]
        : g.length === 2
          ? `${WEEKDAY_SHORT[g[0]]} y ${WEEKDAY_SHORT[g[1]]}`
          : `${WEEKDAY_SHORT[g[0]]} a ${WEEKDAY_SHORT[g[g.length - 1]]}`
    )
    .join(', ');
}

interface PromoConditionFields {
  available_weekdays?: number[] | null;
  available_time_from?: string | null;
  available_time_to?: string | null;
  allowed_payment_methods?: string[] | null;
}

/** Short badge text such as "Mié a Dom · Solo efectivo". Null when there are no conditions. */
export function getPromoConditionsLabel(product: PromoConditionFields): string | null {
  const parts: string[] = [];
  const days = formatWeekdaysLabel(product.available_weekdays);
  if (days) parts.push(days);
  if (product.available_time_from && product.available_time_to) {
    parts.push(`${product.available_time_from.slice(0, 5)} a ${product.available_time_to.slice(0, 5)} hs`);
  }
  const payments = product.allowed_payment_methods;
  if (payments?.length === 1) {
    parts.push(payments[0] === 'cash' ? 'Solo efectivo' : 'Solo transferencia');
  } else if (payments?.length) {
    parts.push('Efectivo o transferencia');
  }
  return parts.length ? parts.join(' · ') : null;
}
