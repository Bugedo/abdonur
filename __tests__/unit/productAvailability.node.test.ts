import assert from 'node:assert/strict';
import test from 'node:test';
import { isProductAvailable } from '../../lib/productAvailability.ts';
import type { Product } from '../../types/index.ts';

const mondayAltaCordobaCashPromo = {
  available_branch_slugs: ['alta-cordoba'],
  available_weekdays: [1],
  allowed_payment_methods: ['cash'],
} satisfies Pick<Product, 'available_branch_slugs' | 'available_weekdays' | 'allowed_payment_methods'>;

test('isProductAvailable allows products without restrictions', () => {
  assert.equal(
    isProductAvailable(
      {
        available_branch_slugs: null,
        available_weekdays: null,
        allowed_payment_methods: null,
      },
      { branchSlug: 'san-vicente', weekday: 0, paymentMethod: 'transfer' }
    ),
    true
  );
});

test('isProductAvailable allows the promo on Monday in Alta Córdoba with cash', () => {
  assert.equal(
    isProductAvailable(mondayAltaCordobaCashPromo, {
      branchSlug: 'alta-cordoba',
      weekday: 1,
      paymentMethod: 'cash',
    }),
    true
  );
});

test('isProductAvailable rejects the promo on Tuesday', () => {
  assert.equal(
    isProductAvailable(mondayAltaCordobaCashPromo, {
      branchSlug: 'alta-cordoba',
      weekday: 2,
      paymentMethod: 'cash',
    }),
    false
  );
});

test('isProductAvailable rejects the promo in another branch', () => {
  assert.equal(
    isProductAvailable(mondayAltaCordobaCashPromo, {
      branchSlug: 'san-vicente',
      weekday: 1,
      paymentMethod: 'cash',
    }),
    false
  );
});

test('isProductAvailable rejects transfer for a cash-only promo', () => {
  assert.equal(
    isProductAvailable(mondayAltaCordobaCashPromo, {
      branchSlug: 'alta-cordoba',
      weekday: 1,
      paymentMethod: 'transfer',
    }),
    false
  );
});

test('isProductAvailable keeps a cash-only promo visible while browsing the menu', () => {
  assert.equal(
    isProductAvailable(mondayAltaCordobaCashPromo, {
      branchSlug: 'alta-cordoba',
      weekday: 1,
    }),
    true
  );
});
