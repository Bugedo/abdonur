import { type NextRequest, NextResponse } from 'next/server';
import { TESTING_MODE } from '@/lib/adminTestingMode';

const SESSION_COOKIE = 'abdonur_admin_session';
/** Keep in sync with SESSION_TTL_SECONDS in lib/adminSession.ts (400 days, the browser cap). */
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export async function middleware(request: NextRequest) {
  if (TESTING_MODE) {
    // In testing mode, skip auth for all admin routes
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;

  // Protect the rest of the admin panel
  if (pathname !== '/admin' && pathname.startsWith('/admin') && !sessionToken) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  // Sliding renewal: every visit pushes the cookie expiry another 400 days, so a device in use never logs out.
  if (sessionToken) {
    response.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_COOKIE_MAX_AGE,
    });
  }
  return response;
}

export const config = {
  matcher: ['/admin/:path*'],
};
