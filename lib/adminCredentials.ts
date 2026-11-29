import { createHmac, timingSafeEqual } from 'crypto';

const DEV_SESSION_SECRET_FALLBACK = 'dev-admin-session-secret-change-me';

export type AdminSession =
  | { role: 'super_admin'; username: 'admin' }
  | { role: 'branch_admin'; username: string; branchId: string; branchSlug: string };

/** `pv` = fingerprint of the password used to log in; changing that password logs those devices out. */
export type SessionPayload = AdminSession & { exp: number; pv?: string };

export function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret) return secret;

  if (process.env.NODE_ENV === 'production') {
    // Refuse to sign/verify sessions with a secret that's sitting in source control.
    throw new Error('ADMIN_SESSION_SECRET must be set in production.');
  }

  return DEV_SESSION_SECRET_FALLBACK;
}

function signPayload(rawPayload: string) {
  return createHmac('sha256', getSessionSecret()).update(rawPayload).digest('base64url');
}

export function encodePayload(payload: SessionPayload) {
  const raw = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = signPayload(raw);
  return `${raw}.${signature}`;
}

/** Short HMAC of the password currently configured for this session's account (null if not configured). */
export function passwordFingerprintFor(session: AdminSession): string | null {
  const password =
    session.role === 'super_admin'
      ? process.env.ADMIN_SUPER_PASSWORD
      : process.env[branchPasswordEnvVar(session.branchSlug)];
  if (!password) return null;
  return createHmac('sha256', getSessionSecret()).update(`pv:${password}`).digest('base64url').slice(0, 16);
}

export function decodePayload(token: string): SessionPayload | null {
  const [raw, receivedSignature] = token.split('.');
  if (!raw || !receivedSignature) return null;

  const expectedSignature = signPayload(raw);
  const received = Buffer.from(receivedSignature);
  const expected = Buffer.from(expectedSignature);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!parsed.role || !parsed.username) return null;
    // Sessions created before fingerprints existed have no `pv`; they still expire on their own (12 h).
    if (parsed.pv !== undefined && parsed.pv !== passwordFingerprintFor(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function safeCompare(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Env var name for a branch's admin password, e.g. 'san-vicente' -> ADMIN_PASSWORD_SAN_VICENTE. */
function branchPasswordEnvVar(branchSlug: string) {
  return `ADMIN_PASSWORD_${branchSlug.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
}

export function isValidSuperAdminPassword(password: string) {
  const expected = process.env.ADMIN_SUPER_PASSWORD;
  if (!expected) return false;
  return safeCompare(password, expected);
}

export function isValidBranchAdminPassword(branchSlug: string, password: string) {
  const expected = process.env[branchPasswordEnvVar(branchSlug)];
  if (!expected) return false;
  return safeCompare(password, expected);
}
