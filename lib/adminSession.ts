import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { TESTING_MODE } from '@/lib/adminTestingMode';
import {
  AdminSession,
  SessionPayload,
  encodePayload,
  decodePayload,
  passwordFingerprintFor,
} from '@/lib/adminCredentials';

export type { AdminSession };
export { isValidSuperAdminPassword, isValidBranchAdminPassword } from '@/lib/adminCredentials';

const ADMIN_SESSION_COOKIE = 'abdonur_admin_session';
/**
 * Devices stay logged in: the cookie lasts 400 days (browser maximum) and middleware renews it on every
 * visit. A session ends only on logout, when that account's password changes, or if ADMIN_SESSION_SECRET rotates.
 */
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 400;
const SESSION_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 365 * 10;

export async function createAdminSession(session: AdminSession) {
  const cookieStore = await cookies();
  const payload: SessionPayload = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + SESSION_TOKEN_TTL_SECONDS,
    pv: passwordFingerprintFor(session) ?? undefined,
  };

  cookieStore.set(ADMIN_SESSION_COOKIE, encodePayload(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = decodePayload(token);
  if (!payload) return null;

  if (payload.role === 'super_admin') {
    return { role: 'super_admin', username: 'admin' };
  }

  return {
    role: 'branch_admin',
    username: payload.username,
    branchId: payload.branchId,
    branchSlug: payload.branchSlug,
  };
}

export async function requireAdminSession() {
  if (TESTING_MODE) {
    return { role: 'super_admin', username: 'admin' } as const;
  }

  const session = await getAdminSession();
  if (!session) redirect('/admin');
  return session;
}

export async function requireSuperAdmin() {
  if (TESTING_MODE) {
    return { role: 'super_admin', username: 'admin' } as const;
  }

  const session = await requireAdminSession();
  if (session.role !== 'super_admin') {
    if (session.role === 'branch_admin') redirect(`/admin/sucursal/${session.branchSlug}`);
    redirect('/admin');
  }
  return session;
}
