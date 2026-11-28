import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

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

  // 2. Public auth routes
  const publicRoutes = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/'];
  const isPublic = publicRoutes.some((r) => pathname === r || pathname.startsWith(r + '?'));

  // 3. Check Session Cookie
  const sessionCookie = request.cookies.get(COOKIE_NAME)?.value;
  const sessionUser = sessionCookie ? await verifySessionToken(sessionCookie) : null;

  // If unauthenticated and trying to access protected route -> Redirect to /login
  if (!sessionUser && !isPublic) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // If authenticated and on login/register -> Redirect to /dashboard
  if (sessionUser && isPublic && pathname !== '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // If accessing /admin, require super_admin role
  if (pathname.startsWith('/admin') && sessionUser?.role !== 'super_admin') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
