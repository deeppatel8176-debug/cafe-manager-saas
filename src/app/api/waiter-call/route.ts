import { NextRequest, NextResponse } from 'next/server';
import { getSession, resolveTenantId } from '@/lib/auth/session';
import { verifyTableQrToken } from '@/lib/auth/token';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.tenant_id) {
      return NextResponse.json({ calls: [] });
    }

    const res = await query(
      `SELECT id, tenant_id, table_number, status, created_at
       FROM waiter_calls
       WHERE tenant_id = $1
         AND status = 'pending'
         AND created_at > NOW() - INTERVAL '30 minutes'
       ORDER BY created_at DESC
       LIMIT 20`,
      [session.tenant_id]
    );

    return NextResponse.json({ calls: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/waiter-call error:', err);
    return NextResponse.json({ calls: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tenantId = await resolveTenantId(body.tenant_id);
    const tableNumber = String(body.table_number || 'Dine-In').trim();

    if (!tenantId) {
      return NextResponse.json({ error: 'Cafe not found' }, { status: 400 });
    }

    const session = await getSession();
    if (!session?.id) {
      const isValidQr = await verifyTableQrToken(tenantId, tableNumber, String(body.qr_token || ''));
      if (!isValidQr) {
        return NextResponse.json({ error: 'Invalid or tampered table QR code.' }, { status: 403 });
      }
    }

    // Verify cafe is on Pro or Enterprise plan
    const tenantRes = await query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]);
    const plan = tenantRes.rows[0]?.plan || 'starter';
    if (plan !== 'pro' && plan !== 'enterprise') {
      return NextResponse.json(
        { error: 'Waiter Calling Bell is available on Pro & Multi-Outlet plans.' },
        { status: 403 }
      );
    }

    const ins = await query(
      `INSERT INTO waiter_calls (tenant_id, table_number, status)
       VALUES ($1, $2, 'pending')
       RETURNING id, tenant_id, table_number, status, created_at`,
      [tenantId, tableNumber]
    );

    return NextResponse.json({ success: true, call: ins.rows[0] }, { status: 201 });
  } catch (err: any) {
    console.error('POST /api/waiter-call error:', err);
    return NextResponse.json({ error: err.message || 'Failed to call waiter' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    if (body.acknowledgeAll) {
      await query(
        `UPDATE waiter_calls SET status = 'acknowledged' WHERE tenant_id = $1 AND status = 'pending'`,
        [session.tenant_id]
      );
    } else if (body.callId) {
      await query(
        `UPDATE waiter_calls SET status = 'acknowledged' WHERE id = $1 AND tenant_id = $2`,
        [body.callId, session.tenant_id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('PATCH /api/waiter-call error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
