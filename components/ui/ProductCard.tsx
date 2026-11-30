'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Product } from '@/types';
import ProductPrice from '@/components/ui/ProductPrice';
import { useCart } from '@/components/cart/CartProvider';
import {
  parseProductIncludes,
  shouldRenderIncludesList,
} from '@/lib/formatProductIncludes';

export interface ProductCartActions {
  getQuantity: (productId: string) => number;
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  /** Adds a product with its required single choice (e.g. the drink of a promo). */
  addWithOption?: (product: Product, choice: string) => void;
}

export function optionDetail(product: Product, choice: string) {
  return `${product.option_label ?? 'Opción'}: ${choice}`;
}

interface ProductCardInnerProps {
  product: Product;
  cartActions: ProductCartActions;
  outOfStock?: boolean;
}

export function ProductCardInner({ product, cartActions, outOfStock = false }: ProductCardInnerProps) {
  const { addItem, removeItem, getQuantity, addWithOption } = cartActions;
  const quantity = getQuantity(product.id);
  const choices = addWithOption && product.option_choices?.length ? product.option_choices : null;
  const [choice, setChoice] = useState<string | null>(null);
  const handleAdd = () => {
    if (!choices) return addItem(product);
    if (choice) addWithOption!(product, choice);
  };
  const normalizedName = product.name.trim().toLowerCase();
  const normalizedDescription = product.description?.trim().toLowerCase() ?? '';
  const shouldShowDescription = Boolean(product.description) && normalizedDescription !== normalizedName;
  const includesList = shouldShowDescription ? parseProductIncludes(product.description) : [];
  const showIncludesList = shouldShowDescription && shouldRenderIncludesList(product.description);

  return (
    <div className={`group flex items-center gap-4 rounded-xl border border-metallic-500/22 bg-surface-800/88 px-4 py-3 shadow-sm shadow-black/25 ring-1 ring-inset ring-metallic-400/[0.07] backdrop-blur-sm transition-[transform,box-shadow,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-metallic-400/40 hover:bg-surface-800/96 hover:shadow-[0_12px_32px_rgba(0,0,0,0.45)] motion-reduce:transition-colors motion-reduce:hover:translate-y-0${outOfStock ? ' opacity-60 grayscale' : ''}`}>
      {product.image_url && (
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
          <Image
            src={product.image_url}
            alt={product.name}
            width={80}
            height={80}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold text-white">{product.name}</h3>
        {outOfStock && (
          <span className="mt-1 inline-block rounded-full border border-red-500/60 bg-red-900/40 px-2 py-0.5 text-xs font-bold text-red-200">
            Sin stock
          </span>
        )}
        {showIncludesList ? (
          <div className="mt-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Incluye:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-stone-400">
              {includesList.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : (
          shouldShowDescription && (
            <p className="mt-0.5 text-sm text-stone-500">{product.description}</p>
          )
        )}
        <ProductPrice product={product} price={product.price} />
        {choices && !outOfStock && (
          <div className="mt-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Elegí {(product.option_label ?? 'una opción').toLowerCase()}:
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {choices.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChoice(c)}
                  aria-pressed={choice === c}
                  className={`rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
                    choice === c
                      ? 'border-metallic-400 bg-metallic-400 text-surface-950'
                      : 'border-surface-500 bg-surface-700 text-stone-200 hover:border-metallic-400/60'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!outOfStock && (
      <div className="flex shrink-0 items-center gap-2">
        {quantity > 0 ? (
          <>
            <button
              type="button"
              onClick={() => removeItem(product.id)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-surface-500 bg-surface-700 text-lg font-bold text-stone-300 transition-[transform,colors] duration-150 ease-out hover:border-red-500 hover:bg-red-900/30 hover:text-red-400 active:scale-95 motion-reduce:active:scale-100"
              aria-label={`Quitar ${product.name}`}
            >
              −
            </button>
            <span className="w-6 text-center text-lg font-bold text-white">{quantity}</span>
          </>
        ) : null}
        <button
          type="button"
          onClick={handleAdd}
          disabled={Boolean(choices) && !choice}
          title={choices && !choice ? `Elegí ${(product.option_label ?? 'una opción').toLowerCase()}` : undefined}
          className="flex h-9 w-9 disabled:cursor-not-allowed disabled:opacity-40 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white transition-[transform,colors] duration-150 ease-out hover:bg-brand-700 active:scale-95 motion-reduce:active:scale-100"
          aria-label={`Agregar ${product.name}`}
        >
          +
        </button>
      </div>
      )}
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  cartActions?: ProductCartActions;
  outOfStock?: boolean;
}

export default function ProductCard({ product, cartActions, outOfStock }: ProductCardProps) {
  const cart = useCart();
  const actions: ProductCartActions = cartActions ?? {
    addItem: cart.addItem,
    removeItem: cart.removeItem,
    getQuantity: cart.getQuantity,
    addWithOption: (p, choice) =>
      cart.addConfiguredCombo({ product: p, displayName: `${p.name} (${choice})`, comboDetail: optionDetail(p, choice) }),
  };
  return <ProductCardInner product={product} cartActions={actions} outOfStock={outOfStock} />;
}
