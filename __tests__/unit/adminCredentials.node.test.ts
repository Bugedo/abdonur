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
