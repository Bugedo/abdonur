import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findOutOfStockItemName,
  getOutOfStockCartMessage,
  isProductStockedAtBranches,
  matchesStockSearch,
  parseComboDetailFlavorNames,
} from '../../lib/branchStockRules.ts';

const oos = [
  { id: 'p1', name: 'Jamón y Queso por Unidad' },
  { id: 'p2', name: 'Kebbe' },
];

const line = (id: string, name: string, comboDetail?: string) => ({ product: { id, name }, comboDetail });

test('parses flavor names from combo detail', () => {
  assert.deepEqual(parseComboDetailFlavorNames('3x Árabe, 9x Jamón y Queso'), ['Árabe', 'Jamón y Queso']);
  assert.deepEqual(parseComboDetailFlavorNames(undefined), []);
});

test('detects out-of-stock product lines', () => {
  assert.equal(findOutOfStockItemName([line('p2', 'Kebbe')], oos), 'Kebbe');
  assert.equal(findOutOfStockItemName([line('p9', 'Otro')], oos), null);
  assert.equal(findOutOfStockItemName([line('p9', 'Otro')], []), null);
});

test('detects out-of-stock flavors inside combos', () => {
  const combo = line('c1', 'Armá tu Docena', '6x Árabe, 6x jamon y queso');
  assert.equal(findOutOfStockItemName([combo], oos), 'Jamón y Queso');
  assert.equal(findOutOfStockItemName([line('c1', 'Armá tu Docena', '12x Árabe')], oos), null);
});

test('cart message names the product', () => {
  assert.match(getOutOfStockCartMessage([line('p2', 'Kebbe')], oos) ?? '', /Kebbe se quedó sin stock en este local/);
  assert.equal(getOutOfStockCartMessage([line('p9', 'x')], oos), null);
});

test('branch slug restriction for stock list', () => {
  assert.equal(isProductStockedAtBranches({ available_branch_slugs: null }, ['a']), true);
  assert.equal(isProductStockedAtBranches({ available_branch_slugs: ['b'] }, ['a']), false);
  assert.equal(isProductStockedAtBranches({ available_branch_slugs: ['b'] }, ['a', 'b']), true);
});

test('search ignores case and accents', () => {
  assert.equal(matchesStockSearch('Jamón y Queso', 'JAMON'), true);
  assert.equal(matchesStockSearch('Kebbe', 'queso'), false);
  assert.equal(matchesStockSearch('Kebbe', ''), true);
});
