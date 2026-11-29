import assert from 'node:assert/strict';
import test from 'node:test';
import { isProductAvailable } from '../../lib/productAvailability.ts';
import { findPromoViolation, getPromoConditionsLabel } from '../../lib/promoRules.ts';

const lunchPromo = {
  available_branch_slugs: ['alta-cordoba'],
  available_weekdays: [1, 2, 3, 4, 5],
  available_time_from: '11:30:00',
  available_time_to: '15:00:00',
  allowed_payment_methods: null,
};

test('time window allows lunch and blocks outside it', () => {
  const base = { branchSlug: 'alta-cordoba', weekday: 2 };
  assert.equal(isProductAvailable(lunchPromo, { ...base, minutes: 12 * 60 }), true);
  assert.equal(isProductAvailable(lunchPromo, { ...base, minutes: 11 * 60 }), false);
  assert.equal(isProductAvailable(lunchPromo, { ...base, minutes: 15 * 60 }), false);
  assert.equal(isProductAvailable(lunchPromo, { ...base, weekday: 6, minutes: 12 * 60 }), false);
});

test('null time window means all day', () => {
  assert.equal(
    isProductAvailable({ available_time_from: null, available_time_to: null }, { branchSlug: 'x', weekday: 0, minutes: 3 * 60 }),
    true
  );
});

test('promos are not stackable', () => {
  const promo = { is_promo: true };
  const normal = { is_promo: false };
  assert.equal(findPromoViolation([{ quantity: 1, product: promo }, { quantity: 3, product: normal }]), null);
  assert.ok(findPromoViolation([{ quantity: 2, product: promo }]));
  assert.ok(findPromoViolation([{ quantity: 1, product: promo }, { quantity: 1, product: promo }]));
});

test('promo conditions label', () => {
  assert.equal(
    getPromoConditionsLabel({ available_weekdays: [3, 4, 5, 6, 0], allowed_payment_methods: ['cash'] }),
    'Mié a Dom · Solo efectivo'
  );
  assert.equal(
    getPromoConditionsLabel({ available_weekdays: [0, 1, 2, 3, 4, 5, 6], allowed_payment_methods: ['cash', 'transfer'] }),
    'Todos los días · Efectivo o transferencia'
  );
  assert.equal(getPromoConditionsLabel(lunchPromo), 'Lun a Vie · 11:30 a 15:00 hs');
});
