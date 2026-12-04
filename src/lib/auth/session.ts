import { cookies } from 'next/headers';
import {
  COOKIE_NAME,
  type SessionUser,
  base64UrlEncode,
  sign,
  verifySessionToken,
} from './token';

export type { SessionUser };

export async function createSession(user: SessionUser) {
  const payload = JSON.stringify(user);
  const encoded = base64UrlEncode(payload);
  const signature = await sign(encoded);
  const token = `${encoded}.${signature}`;

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return token;
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME);
  if (!cookie?.value) return null;

  return await verifySessionToken(cookie.value);
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toValidUuidOrNull(val: unknown): string | null {
  if (!val || typeof val !== 'string') return null;
  return UUID_REGEX.test(val) ? val : null;
}

/**
 * Resolve tenant_id from the current authenticated session, or an explicit valid UUID,
 * falling back to the most recent active tenant for unauthenticated public QR requests.
 */
export async function resolveTenantId(explicitTenantId?: unknown): Promise<string | null> {
  const validExplicit = toValidUuidOrNull(explicitTenantId);
  if (validExplicit) return validExplicit;

  const session = await getSession();
  if (session?.tenant_id) return session.tenant_id;

  const { query } = await import('@/lib/db');
  const demoRes = await query(`SELECT id FROM tenants WHERE slug = 'demo-cafe' AND is_active = true LIMIT 1`);
  if (demoRes.rows[0]?.id) return demoRes.rows[0].id;

  const res = await query(`SELECT id FROM tenants WHERE is_active = true ORDER BY created_at DESC LIMIT 1`);
  return res.rows[0]?.id || null;
}

export { COOKIE_NAME, verifySessionToken };
