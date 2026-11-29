import assert from 'node:assert/strict';
import test from 'node:test';

process.env.ADMIN_SUPER_PASSWORD = 'super-secret-test-password';
process.env.ADMIN_PASSWORD_SAN_VICENTE = 'branch-secret-test-password';
delete process.env.ADMIN_PASSWORD_ALBERDI;

const { isValidSuperAdminPassword, isValidBranchAdminPassword } = await import(
  '../../lib/adminCredentials.ts'
);

test('isValidSuperAdminPassword accepts the configured password and rejects others', () => {
  assert.equal(isValidSuperAdminPassword('super-secret-test-password'), true);
  assert.equal(isValidSuperAdminPassword('wrong'), false);
  assert.equal(isValidSuperAdminPassword(''), false);
});

test('isValidBranchAdminPassword accepts the configured password for that branch only', () => {
  assert.equal(isValidBranchAdminPassword('san-vicente', 'branch-secret-test-password'), true);
  assert.equal(isValidBranchAdminPassword('san-vicente', 'wrong'), false);
});

test('isValidBranchAdminPassword fails closed when no password is configured for the branch', () => {
  assert.equal(isValidBranchAdminPassword('alberdi', 'anything'), false);
  assert.equal(isValidBranchAdminPassword('alberdi', ''), false);
});

test('long-lived sessions are revoked when the account password changes', async () => {
  const { encodePayload, decodePayload, passwordFingerprintFor } = await import('../../lib/adminCredentials.ts');
  process.env.ADMIN_PASSWORD_ALBERDI = 'laben1111';
  const session = { role: 'branch_admin' as const, username: 'alberdi', branchId: 'b1', branchSlug: 'alberdi' };
  const far = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365 * 10;
  const token = encodePayload({ ...session, exp: far, pv: passwordFingerprintFor(session) ?? undefined });
  assert.ok(decodePayload(token), 'valid with current password');
  process.env.ADMIN_PASSWORD_ALBERDI = 'laben2222';
  assert.equal(decodePayload(token), null, 'revoked after password change');
  const legacy = encodePayload({ ...session, exp: far });
  assert.ok(decodePayload(legacy), 'legacy token without fingerprint still accepted until its exp');
});
