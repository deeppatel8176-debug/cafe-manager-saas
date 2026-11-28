import { Pool } from 'pg';
import dns from 'dns';

// Ensure Node.js preserves DNS record order (critical for IPv6-only Supabase direct DB hosts)
try {
  dns.setDefaultResultOrder('verbatim');
} catch {
  // Ignore if unsupported in current runtime
}

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:Saas_DB_123@db.ljpyhufcvvxgkmszohpw.supabase.co:5432/postgres';

const poolConfig = {
  connectionString,
  ssl: { rejectUnauthorized: false },
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  keepAlive: true,
};

let pool: Pool;

declare global {
  var _pgPool: Pool | undefined;
}

if (process.env.NODE_ENV === 'production') {
  pool = new Pool(poolConfig);
} else {
  if (!global._pgPool) {
    global._pgPool = new Pool(poolConfig);
  }
  pool = global._pgPool;
}

const TRANSIENT_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE']);

export async function query(text: string, params?: any[]) {
  let lastError: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await pool.query(text, params);
    } catch (err: any) {
      lastError = err;
      const isTransient = TRANSIENT_CODES.has(err?.code) || String(err?.message || '').includes('ENOTFOUND');
      if (!isTransient || attempt === 2) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
  throw lastError;
}

export { pool };
