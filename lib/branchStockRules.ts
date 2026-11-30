// @ts-expect-error Node's type-stripping test runner requires explicit TypeScript extensions.
import { stripPresentationFromFlavorName } from './empanadaMenu.ts';

/** A product flagged as out of stock at a branch. */
export interface OutOfStockProduct {
  id: string;
  name: string;
}

interface StockCheckItem {
  product: { id: string; name: string };
  comboDetail?: string | null;
}

function normalizeName(value: string): string {
  return stripPresentationFromFlavorName(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Flavor names in a combo detail such as "3x Árabe, 9x Jamón y Queso" (without quantities). */
export function parseComboDetailFlavorNames(detail: string | null | undefined): string[] {
  if (!detail) return [];
  return detail
    .split(',')
    .map((part) => part.trim().replace(/^\d+\s*x\s+/i, ''))
    .filter(Boolean);
}

/** Returns the display name of the first out-of-stock product found in the order lines, or null. */
export function findOutOfStockItemName(
  items: StockCheckItem[],
  outOfStock: OutOfStockProduct[]
): string | null {
  if (outOfStock.length === 0) return null;
  const ids = new Set(outOfStock.map((p) => p.id));
  const flavorNames = new Map(outOfStock.map((p) => [normalizeName(p.name), stripPresentationFromFlavorName(p.name)]));

  for (const item of items) {
    if (ids.has(item.product.id)) {
      return outOfStock.find((p) => p.id === item.product.id)?.name ?? item.product.name;
    }
    for (const flavor of parseComboDetailFlavorNames(item.comboDetail)) {
      const match = flavorNames.get(normalizeName(flavor));
      if (match) return match;
    }
  }
  return null;
}

export function outOfStockMessage(name: string): string {
  return `${name} se quedó sin stock en este local. Sacalo del pedido para continuar.`;
}

/** Message for the first out-of-stock line, or null when everything is available. */
export function getOutOfStockCartMessage(
  items: StockCheckItem[],
  outOfStock: OutOfStockProduct[]
): string | null {
  const name = findOutOfStockItemName(items, outOfStock);
  return name ? outOfStockMessage(name) : null;
}

/** Whether a product can be toggled at a branch, given its slug restriction. */
export function isProductStockedAtBranches(
  product: { available_branch_slugs?: string[] | null },
  branchSlugs: string[]
): boolean {
  const restricted = product.available_branch_slugs;
  if (!restricted?.length) return true;
  return branchSlugs.some((slug) => restricted.includes(slug));
}

/** Case/accent-insensitive search used by the panel's stock screen. */
export function matchesStockSearch(name: string, query: string): boolean {
  const q = normalizeName(query);
  if (!q) return true;
  return normalizeName(name).includes(q);
}
