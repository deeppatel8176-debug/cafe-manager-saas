import { cookies } from 'next/headers';

const SESSION_SECRET = process.env.SESSION_SECRET || 'cafe-manager-saas-super-secret-key-32chars';
const COOKIE_NAME = 'saas_auth_session';

export interface SessionUser {
  id: string;
  email: string;
  role: string;
  tenant_id: string;
  full_name: string;
}

// Simple base64url encode/decode
function base64UrlEncode(str: string): string {
  return Buffer.from(str).toString('base64url');
}

function base64UrlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf-8');
}

// Sign payload using HMAC-SHA256
async function sign(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Buffer.from(signature).toString('base64url');
}

// Verify token
async function verify(token: string): Promise<SessionUser | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encodedPayload, receivedSignature] = parts;
    const expectedSignature = await sign(encodedPayload);

    if (receivedSignature !== expectedSignature) {
      return null;
    }

    const json = base64UrlDecode(encodedPayload);
    return JSON.parse(json) as SessionUser;
  } catch {
    return null;
  }
}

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

  return await verify(cookie.value);
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export { COOKIE_NAME, verify as verifySessionToken };
