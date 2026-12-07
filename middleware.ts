import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_NAME, verifySessionToken } from '@/lib/auth/token';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Customer-facing public routes (QR menu, invoices)
  const isCustomerFacing =
    pathname.startsWith('/t/') ||
    pathname === '/t' ||
    pathname.startsWith('/invoice/') ||
    pathname.startsWith('/m/') ||
    pathname.startsWith('/api/');

  if (isCustomerFacing) {
    return NextResponse.next();
  }

  // 2. Admin login page is always public
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // 3. Check Session Cookie
  const sessionCookie = request.cookies.get(COOKIE_NAME)?.value;
  const sessionUser = sessionCookie ? await verifySessionToken(sessionCookie) : null;

  // 4. /admin/* routes — require platform super_admin; redirect to /admin/login if not
  if (pathname.startsWith('/admin')) {
    if (!sessionUser || sessionUser.role !== 'super_admin' || !sessionUser.is_platform_admin) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/admin/login';
      return NextResponse.redirect(redirectUrl);
    }
    return NextResponse.next();
  }

  // 5. Public auth routes for cafe users
  const publicRoutes = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/auth/callback',
    '/verify-email',
    '/privacy-policy',
    '/terms',
    '/',
  ];
  const isPublic = publicRoutes.some((r) => pathname === r || pathname.startsWith(r + '?'));

  // If unauthenticated and trying to access protected route -> Redirect to /login
  if (!sessionUser && !isPublic) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // If authenticated and on login/register/forgot-password -> Redirect to role home
  // (Never redirect away from /reset-password, /auth/callback, /privacy-policy, /terms)
  const authEntryRoutes = ['/login', '/register', '/forgot-password'];
  if (sessionUser && authEntryRoutes.includes(pathname)) {
    const roleHome =
      sessionUser.role === 'waiter' || sessionUser.role === 'cashier'
        ? '/pos'
        : sessionUser.role === 'kitchen_staff'
        ? '/kitchen'
        : '/dashboard';
    return NextResponse.redirect(new URL(roleHome, request.url));
  }

  // Waiter role restriction: POS Terminal (/pos) ONLY — all other pages hidden/blocked
  if (sessionUser?.role === 'waiter' && !isPublic && pathname !== '/pos' && !pathname.startsWith('/pos/')) {
    return NextResponse.redirect(new URL('/pos', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logo.png|manifest.json|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|json)$).*)',
  ],
};
