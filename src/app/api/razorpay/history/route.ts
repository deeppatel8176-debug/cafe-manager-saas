import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantRes = await query(
      `SELECT id, name, plan, subscription_status, trial_ends_at, max_outlets, max_staff, parent_tenant_id
       FROM tenants WHERE id = $1 LIMIT 1`,
      [session.tenant_id]
    );
    const tenant = tenantRes.rows[0] || null;
    const rootTenantId = tenant?.parent_tenant_id || session.tenant_id;

    const paymentsRes = await query(
      `SELECT id, plan_id, billing_cycle, amount::numeric as amount, currency, razorpay_order_id, razorpay_payment_id, status, created_at, paid_at
       FROM subscription_payments
       WHERE tenant_id = $1 OR tenant_id IN (SELECT id FROM tenants WHERE parent_tenant_id = $1)
       ORDER BY created_at DESC
       LIMIT 20`,
      [rootTenantId]
    );

    const payments = (paymentsRes.rows || []).map((r) => ({
      ...r,
      amount: Number(r.amount) || 0,
    }));

    return NextResponse.json({ tenant, payments });
  } catch (err: any) {
    console.error('GET /api/razorpay/history error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
