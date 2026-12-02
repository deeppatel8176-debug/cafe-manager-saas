import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      return NextResponse.json({ error: 'Razorpay secret not configured.' }, { status: 500 });
    }

    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
    }

    // Verify HMAC-SHA256 signature
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      await query(
        `UPDATE subscription_payments SET status = 'failed' WHERE razorpay_order_id = $1`,
        [razorpay_order_id]
      ).catch(() => {});
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    // Look up the order in subscription_payments
    const payRes = await query(
      `SELECT id, tenant_id, plan_id, billing_cycle, amount
       FROM subscription_payments
       WHERE razorpay_order_id = $1
       LIMIT 1`,
      [razorpay_order_id]
    );

    if (payRes.rows.length === 0) {
      return NextResponse.json({ error: 'Payment order record not found.' }, { status: 404 });
    }

    const paymentRow = payRes.rows[0];
    const planId = paymentRow.plan_id;
    const durationDays = paymentRow.billing_cycle === 'yearly' ? 365 : 30;

    // Mark payment as paid
    await query(
      `UPDATE subscription_payments
       SET status = 'paid',
           razorpay_payment_id = $1,
           razorpay_signature = $2,
           paid_at = NOW()
       WHERE id = $3`,
      [razorpay_payment_id, razorpay_signature, paymentRow.id]
    );

    // Resolve root tenant & plan limits
    const tenantRes = await query(
      `SELECT id, parent_tenant_id FROM tenants WHERE id = $1 LIMIT 1`,
      [paymentRow.tenant_id]
    );
    const rootTenantId = tenantRes.rows[0]?.parent_tenant_id || paymentRow.tenant_id;

    const planMetaRes = await query(
      `SELECT COALESCE(max_outlets, 1) as max_outlets, COALESCE(max_staff, 5) as max_staff
       FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [planId]
    ).catch(() => ({ rows: [] as any[] }));

    const maxOutlets =
      Number(planMetaRes.rows[0]?.max_outlets) || (planId === 'enterprise' ? 4 : 1);
    const maxStaff =
      Number(planMetaRes.rows[0]?.max_staff) ||
      (planId === 'enterprise' ? 999 : planId === 'pro' ? 5 : 1);

    // Activate / renew subscription on root tenant & all child outlets
    const updatedTenantRes = await query(
      `UPDATE tenants
       SET plan = $1::subscription_plan,
           subscription_status = 'active',
           is_active = true,
           max_outlets = $2,
           max_staff = $3,
           trial_ends_at = GREATEST(COALESCE(trial_ends_at, NOW()), NOW()) + ($4 || ' days')::INTERVAL,
           updated_at = NOW()
       WHERE id = $5 OR parent_tenant_id = $5
       RETURNING trial_ends_at`,
      [planId, maxOutlets, maxStaff, durationDays, rootTenantId]
    );

    return NextResponse.json({
      success: true,
      plan: planId,
      billingCycle: paymentRow.billing_cycle,
      expiresAt: updatedTenantRes.rows[0]?.trial_ends_at || null,
    });
  } catch (err: any) {
    console.error('POST /api/razorpay/verify error:', err);
    return NextResponse.json({ error: err.message || 'Verification failed' }, { status: 500 });
  }
}
