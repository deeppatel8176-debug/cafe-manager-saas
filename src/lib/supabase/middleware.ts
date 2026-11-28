import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Do not add any logic between createServerClient and
  // supabase.auth.getUser(). It may cause session bugs.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Public routes — no auth needed
  const publicRoutes = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/'];
  const isPublic = publicRoutes.some((r) => pathname === r || pathname.startsWith(r + '?'));

  // Customer-facing public routes (QR menu, invoice viewer)
  const isCustomerFacing =
    pathname.startsWith('/t/') || pathname === '/t' || pathname.startsWith('/invoice/') || pathname.startsWith('/m/');

  if (isCustomerFacing) {
    return supabaseResponse;
  }

  if (!user && !isPublic) {
    // Redirect unauthenticated users to login
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isPublic && pathname !== '/') {
    // Redirect already-logged-in users away from auth pages
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return supabaseResponse;
}
