import type { Product } from '@/types';
import { getPromoConditionsLabel } from '@/lib/promoRules';

const currency = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
});

interface ProductPriceProps {
  product: Pick<
    Product,
    | 'compare_at_price'
    | 'is_promo'
    | 'available_weekdays'
    | 'available_time_from'
    | 'available_time_to'
    | 'allowed_payment_methods'
  >;
  /** Final price to display (already multiplied when needed). */
  price: number;
  /** Multiplier applied to compare_at_price (e.g. dozens in a combo). */
  multiplier?: number;
}

/** Price with optional struck-through previous price and promo conditions badge. */
export default function ProductPrice({ product, price, multiplier = 1 }: ProductPriceProps) {
  const compareAt = product.compare_at_price ? product.compare_at_price * multiplier : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const conditions = product.is_promo ? getPromoConditionsLabel(product) : null;

  return (
    <div className="mt-1">
      <p className="flex flex-wrap items-baseline gap-x-2">
        {hasDiscount && (
          <span className="text-sm text-stone-500 line-through decoration-red-400/70">
            {currency.format(compareAt)}
          </span>
        )}
        <span className="text-lg font-bold text-metallic-400">{currency.format(price)}</span>
      </p>
      {conditions && (
        <span className="mt-1 inline-block rounded-full border border-brand-500/50 bg-brand-600/15 px-2 py-0.5 text-[11px] font-semibold text-brand-500">
          {conditions}
        </span>
      )}
    </div>
  );
}
