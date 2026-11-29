import assert from 'node:assert/strict';
import test from 'node:test';
import { getBranchClosedCustomerMessage, getEffectiveBranchStatus } from '../../lib/branchOpenStatus.ts';

const hours = 'Lun a Dom 10:00 - 23:00';
// 2026-11-25 is a Wednesday. Argentina is UTC-3.
const inHours = new Date('2026-11-25T15:00:00Z'); // 12:00 ART
const outOfHours = new Date('2026-11-25T07:00:00Z'); // 04:00 ART

test('auto follows the schedule', () => {
  const open = getEffectiveBranchStatus({ opening_hours: hours }, inHours);
  assert.equal(open.isOpen, true);
  assert.equal(open.source, 'schedule');
  assert.equal(getEffectiveBranchStatus({ opening_hours: hours, manual_status: 'auto' }, outOfHours).isOpen, false);
});

test('manual open overrides a closed schedule', () => {
  const status = getEffectiveBranchStatus({ opening_hours: hours, manual_status: 'open' }, outOfHours);
  assert.equal(status.isOpen, true);
  assert.equal(status.source, 'manual');
  assert.equal(status.scheduleOpen, false);
});

test('manual closed overrides an open schedule', () => {
  const status = getEffectiveBranchStatus({ opening_hours: hours, manual_status: 'closed' }, inHours);
  assert.equal(status.isOpen, false);
  assert.equal(status.source, 'manual');
  assert.equal(status.scheduleOpen, true);
});

test('expired manual_status_until falls back to auto', () => {
  const status = getEffectiveBranchStatus(
    { opening_hours: hours, manual_status: 'closed', manual_status_until: '2026-11-25T14:00:00Z' },
    inHours
  );
  assert.equal(status.isOpen, true);
  assert.equal(status.source, 'schedule');
  assert.equal(status.manualStatus, 'auto');
});

test('future manual_status_until keeps the override and shows the reopen time', () => {
  const status = getEffectiveBranchStatus(
    { opening_hours: hours, manual_status: 'closed', manual_status_until: '2026-11-25T18:00:00Z' },
    inHours
  );
  assert.equal(status.isOpen, false);
  assert.equal(status.manualUntil, '2026-11-25T18:00:00Z');
  assert.match(getBranchClosedCustomerMessage(hours, status), /Cerrado momentáneamente y vuelve a abrir a las 15:00/);
});
