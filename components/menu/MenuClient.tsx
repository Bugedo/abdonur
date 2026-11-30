'use client';

import { Product, ProductCategory } from '@/types';
import CartSummary from '@/components/cart/CartSummary';
import ProductCard from '@/components/ui/ProductCard';
import ComboProductCard from '@/components/menu/ComboProductCard';
import BranchClosedNotice from '@/components/ui/BranchClosedNotice';
import { buildEmpanadaMenuSections, canonicalComboDisplayName, withDisplayName } from '@/lib/empanadaMenu';
import type { BranchManualStatus } from '@/lib/branchOpenStatus';
import type { OutOfStockProduct } from '@/lib/branchStockRules';
import { useBranchStatus } from '@/components/ui/useBranchStatus';

interface MenuClientProps {
  products: Product[];
  branchId: string;
  branchSlug: string;
  openingHours: string;
  manualStatus?: BranchManualStatus | null;
  manualStatusUntil?: string | null;
  outOfStock?: OutOfStockProduct[];
}

const categoryTitles: Record<ProductCategory, string> = {
  empanadas: 'Empanadas Árabes',
  comidas: 'Comidas y Platos',
  postres: 'Postres Árabes',
};

const categoryOrder: ProductCategory[] = ['empanadas', 'comidas', 'postres'];

export default function MenuClient({ products, branchId, branchSlug, openingHours, manualStatus, manualStatusUntil, outOfStock = [] }: MenuClientProps) {
  const outOfStockIds = outOfStock.map((p) => p.id);
  const isOut = (id: string) => outOfStockIds.includes(id);
  const branchStatus = useBranchStatus({ openingHours, manualStatus, manualStatusUntil });
  const regularProducts = products.filter((product) => !product.is_promo);
  const promoItems = products.filter((product) => product.is_promo);
  const { fatayRows, sfihasFlavorSections, comboProducts, comboFlavorProducts } =
    buildEmpanadaMenuSections(regularProducts);
  const placedEmpanadaProductIds = new Set([
    ...fatayRows,
    ...sfihasFlavorSections.flatMap((section) => section.rows),
    ...comboProducts,
  ].map((product) => product.id));
  const promoProducts = [
    ...promoItems,
    ...regularProducts.filter(
      (product) => product.category === 'empanadas' && !placedEmpanadaProductIds.has(product.id)
    ),
  ];

  const productsByCategory = regularProducts.reduce(
    (acc, product) => {
      (acc[product.category] = acc[product.category] || []).push(product);
      return acc;
    },
    {} as Record<ProductCategory, Product[]>
  );

  return (
    <>
      {branchStatus?.isOpen === false && (
        <BranchClosedNotice openingHours={openingHours} status={branchStatus} className="mt-6" />
      )}

      {products.length > 0 ? (
        <div className="menu-category-stack mt-6 space-y-10 pb-44">
          {promoProducts.length > 0 && (
            <section className="animate-menu-section rounded-2xl border-2 border-metallic-400/70 bg-gradient-to-br from-red-950/80 via-surface-800 to-surface-800 p-4 shadow-[0_0_28px_rgba(212,175,55,0.18)]">
              <h2 className="font-display mb-4 border-b border-metallic-400/50 pb-2 text-2xl font-bold text-metallic-300">
                🔥 Promos de hoy
              </h2>
              <div className="space-y-3">
                {promoProducts.map((product) => (
                  <ProductCard key={product.id} product={product} outOfStock={isOut(product.id)} />
                ))}
              </div>
            </section>
          )}
          {categoryOrder
            .filter((cat) => productsByCategory[cat]?.length || (cat === 'empanadas' && promoItems.length > 0))
            .map((category) => (
              <div key={category} className="animate-menu-section">
                <h2 className="font-display mb-4 border-b border-metallic-500/35 pb-2 text-2xl font-semibold text-metallic-300 transition-[color,border-color] duration-200 ease-out hover:border-metallic-400/55 hover:text-metallic-200">
                  {categoryTitles[category]}
                </h2>
                {category === 'empanadas' ? (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-semibold tracking-[0.12em] text-brand-500">Fatay</h3>
                      {fatayRows.map((product) => (
                        <ProductCard key={`${product.id}-${product.name}`} product={product} outOfStock={isOut(product.id)} />
                      ))}
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-display text-base font-semibold tracking-[0.12em] text-brand-500">Sfihas</h3>
                      {sfihasFlavorSections.map((section, index) => (
                        <div key={section.flavorKey} className="space-y-3">
                          {index > 0 && (
                            <div className="mx-1 h-px bg-gradient-to-r from-transparent via-metallic-500/40 to-transparent" />
                          )}
                          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                            {section.flavorLabel}
                          </p>
                          {section.rows.map((product) => (
                            <ProductCard key={`${product.id}-${product.name}`} product={product} outOfStock={isOut(product.id)} />
                          ))}
                        </div>
                      ))}
                    </div>

                    {comboProducts.length > 0 && (
                      <div className="pt-2">
                        <h3 className="font-display mb-3 border-t border-metallic-500/30 pt-4 text-base font-semibold tracking-wide text-brand-500">
                          Armá tu Docena
                        </h3>
                        <div className="space-y-3">
                          {comboProducts.map((product) => (
                            <ComboProductCard
                              key={product.id}
                              product={withDisplayName(product, canonicalComboDisplayName())}
                              flavorProducts={comboFlavorProducts}
                              outOfStock={isOut(product.id)}
                              outOfStockFlavorIds={outOfStockIds}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {productsByCategory[category].map((product) => (
                      <ProductCard key={product.id} product={product} outOfStock={isOut(product.id)} />
                    ))}
                  </div>
                )}
              </div>
            ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-metallic-500/35 bg-surface-800/90 p-12 text-center text-stone-500 backdrop-blur-sm">
          <p>No hay productos disponibles en este momento.</p>
        </div>
      )}

      <CartSummary
        branchId={branchId}
        branchSlug={branchSlug}
        openingHours={openingHours}
        manualStatus={manualStatus}
        manualStatusUntil={manualStatusUntil}
        outOfStock={outOfStock}
      />
    </>
  );
}
