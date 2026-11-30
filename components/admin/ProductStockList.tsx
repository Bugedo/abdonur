'use client';

import { useMemo, useState } from 'react';
import { matchesStockSearch } from '@/lib/branchStockRules';

export interface StockProduct {
  id: string;
  name: string;
  category: string;
}

interface ProductStockListProps {
  products: StockProduct[];
  isOut: (productId: string) => boolean;
  onToggle: (productId: string, inStock: boolean) => void;
  pendingIds: string[];
  error: string | null;
}

const CATEGORY_TITLES: Record<string, string> = {
  empanadas: 'Empanadas',
  comidas: 'Comidas y platos',
  postres: 'Postres',
};
const CATEGORY_ORDER = ['empanadas', 'comidas', 'postres'];

export default function ProductStockList({ products, isOut, onToggle, pendingIds, error }: ProductStockListProps) {
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const filtered = products.filter((p) => matchesStockSearch(p.name, query));
    const byCat = new Map<string, StockProduct[]>();
    for (const p of filtered) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p]);
    const cats = [...byCat.keys()].sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a);
      const ib = CATEGORY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return cats.map((c) => ({ category: c, items: byCat.get(c) ?? [] }));
  }, [products, query]);

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-1 bg-surface-800 px-1 pb-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar producto"
          aria-label="Buscar producto"
          className="min-h-12 w-full rounded-xl border border-surface-500 bg-surface-700 px-4 text-base text-white placeholder:text-stone-400"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-700 bg-red-900/40 px-3 py-2 text-sm font-semibold text-red-100">
          {error}
        </p>
      )}

      {groups.length === 0 && (
        <p className="py-6 text-center text-base text-stone-300">No hay productos que coincidan.</p>
      )}

      {groups.map((group) => (
        <section key={group.category} className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-stone-300">
            {CATEGORY_TITLES[group.category] ?? group.category}
          </h3>
          {group.items.map((product) => {
            const out = isOut(product.id);
            const pending = pendingIds.includes(product.id);
            return (
              <div
                key={product.id}
                className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-surface-500 bg-surface-700 px-3 py-2"
              >
                <span className={`min-w-0 flex-1 text-base font-bold ${out ? 'text-stone-400' : 'text-white'}`}>
                  {product.name}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!out}
                  aria-label={`${product.name}: ${out ? 'Sin stock' : 'Disponible'}`}
                  disabled={pending}
                  onClick={() => onToggle(product.id, out)}
                  className={`min-h-12 w-32 shrink-0 touch-manipulation rounded-xl border-2 px-2 text-base font-black text-white transition active:scale-95 disabled:opacity-60 ${
                    out ? 'border-red-300 bg-red-700' : 'border-emerald-300 bg-emerald-700'
                  }`}
                >
                  {out ? 'Sin stock' : 'Disponible'}
                </button>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
