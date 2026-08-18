import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canCancelOrder,
  canTransitionStatus,
  getActionableStatuses,
  getNextStatuses,
} from '../../lib/orderStatusWorkflow.ts';

test('getNextStatuses includes cancelled from new, confirmed, on_the_way and ready', () => {
  assert.deepEqual(getNextStatuses('new'), ['confirmed', 'cancelled']);
  assert.deepEqual(getNextStatuses('confirmed'), ['on_the_way', 'ready', 'cancelled']);
  assert.deepEqual(getNextStatuses('on_the_way'), ['completed', 'cancelled']);
  assert.deepEqual(getNextStatuses('ready'), ['completed', 'cancelled']);
});

test('can cancel from new, confirmed, on_the_way and ready; not from completed or cancelled', () => {
  assert.equal(canCancelOrder('new'), true);
  assert.equal(canCancelOrder('confirmed'), true);
  assert.equal(canCancelOrder('on_the_way'), true);
  assert.equal(canCancelOrder('ready'), true);
  assert.equal(canCancelOrder('completed'), false);
  assert.equal(canCancelOrder('cancelled'), false);
});

test('canTransitionStatus allows cancellation paths only when valid', () => {
  assert.equal(canTransitionStatus('new', 'cancelled'), true);
  assert.equal(canTransitionStatus('confirmed', 'cancelled'), true);
  assert.equal(canTransitionStatus('on_the_way', 'cancelled'), true);
  assert.equal(canTransitionStatus('completed', 'cancelled'), false);
});

test('getActionableStatuses filters on_the_way/ready by delivery method', () => {
  assert.deepEqual(getActionableStatuses('confirmed', 'delivery'), ['on_the_way', 'cancelled']);
  assert.deepEqual(getActionableStatuses('confirmed', 'pickup'), ['ready', 'cancelled']);
  assert.deepEqual(getActionableStatuses('on_the_way', 'delivery'), ['completed', 'cancelled']);
});
