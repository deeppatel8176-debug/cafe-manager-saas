const SESSION_SECRET = process.env.SESSION_SECRET || 'cafe-manager-saas-super-secret-key-32chars';
export const COOKIE_NAME = 'saas_auth_session';

export interface SessionUser {
  id: string;
  email: string;
  role: string;
  tenant_id: string;
  full_name: string;
  is_platform_admin?: boolean;
}

export function base64UrlEncode(str: string): string {
  return Buffer.from(str).toString('base64url');
}

export function base64UrlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf-8');
}

// Sign payload using HMAC-SHA256
export async function sign(payload: string): Promise<string> {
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
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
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

// Sign Table QR URL payload so customers cannot tamper with table numbers (e.g. T2 -> T3)
export async function signTableQrToken(tenantId: string, tableNumber: string): Promise<string> {
  const normalized = `qr:${tenantId.trim().toLowerCase()}:${tableNumber.trim().toUpperCase()}`;
  const sig = await sign(normalized);
  return sig.slice(0, 22);
}

export async function verifyTableQrToken(
  tenantId: string,
  tableNumber: string,
  token: string
): Promise<boolean> {
  if (!tenantId || !tableNumber || !token) return false;
  const expected = await signTableQrToken(tenantId, tableNumber);
  return token.trim() === expected;
}

export interface PasswordResetPayload {
  id: string;
  email: string;
  hp: string; // prefix of current password_hash so token becomes invalid once password changes
  exp: number;
}

export async function signPasswordResetToken(
  userId: string,
  email: string,
  passwordHashPrefix: string
): Promise<string> {
  const payload: PasswordResetPayload = {
    id: userId,
    email: email.toLowerCase(),
    hp: passwordHashPrefix,
    exp: Date.now() + 30 * 60 * 1000, // 30 minutes
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = await sign(encoded);
  return `${encoded}.${signature}`;
}

export async function verifyPasswordResetToken(token: string): Promise<PasswordResetPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, receivedSignature] = parts;
    const expectedSignature = await sign(encodedPayload);
    if (receivedSignature !== expectedSignature) return null;

    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as PasswordResetPayload;
    if (!parsed?.id || !parsed?.email || !parsed?.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
