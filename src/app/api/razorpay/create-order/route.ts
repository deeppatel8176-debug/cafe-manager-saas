import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Please log in to upgrade your subscription.' }, { status: 401 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay API keys are not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const planId = String(body.planId || '').trim().toLowerCase();
    const billingCycle = body.billingCycle === 'yearly' ? 'yearly' : 'monthly';

    if (!['starter', 'pro', 'enterprise'].includes(planId)) {
      return NextResponse.json({ error: 'Invalid subscription plan selected.' }, { status: 400 });
    }

    // Fetch authoritative plan pricing from DB
    const planRes = await query(
      `SELECT id, name, monthly_price::numeric as monthly_price, yearly_price::numeric as yearly_price
       FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [planId]
    );

    if (planRes.rows.length === 0) {
      return NextResponse.json({ error: 'Selected plan not found.' }, { status: 404 });
    }

    const plan = planRes.rows[0];
    const monthlyPrice = Number(plan.monthly_price) || 0;
    const yearlyMonthlyRate = Number(plan.yearly_price) || monthlyPrice;
    const amountInr = billingCycle === 'yearly' ? Math.round(yearlyMonthlyRate * 12) : Math.round(monthlyPrice);

    if (amountInr <= 0) {
      return NextResponse.json({ error: 'Invalid plan amount.' }, { status: 400 });
    }

    const amountPaise = amountInr * 100;
    const receipt = `sub_${session.tenant_id.slice(0, 8)}_${Date.now()}`;

    // Create order via Razorpay Orders API
    const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          tenant_id: session.tenant_id,
          plan_id: planId,
          billing_cycle: billingCycle,
          user_email: session.email,
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData.id) {
      console.error('Razorpay order error:', rzpData);
      return NextResponse.json(
        { error: rzpData?.error?.description || 'Failed to initiate Razorpay order.' },
        { status: 502 }
      );
    }

    // Record pending payment in DB
    await query(
      `INSERT INTO subscription_payments (tenant_id, plan_id, billing_cycle, amount, currency, razorpay_order_id, status)
       VALUES ($1, $2, $3, $4, 'INR', $5, 'created')`,
      [session.tenant_id, planId, billingCycle, amountInr, rzpData.id]
    );

    return NextResponse.json({
      orderId: rzpData.id,
      amount: amountPaise,
      amountInr,
      currency: 'INR',
      keyId,
      planId,
      planName: plan.name,
      billingCycle,
    });
  } catch (err: any) {
    console.error('POST /api/razorpay/create-order error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
