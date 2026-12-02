import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { createSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { access_token } = await req.json();
    if (!access_token) {
      return NextResponse.json({ error: 'Missing Google access token.' }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Supabase Auth is not configured.' }, { status: 500 });
    }

    // Verify access token directly with Supabase Auth
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
        apikey: supabaseAnonKey,
      },
    });

    if (!userRes.ok) {
      return NextResponse.json({ error: 'Invalid or expired Google session.' }, { status: 401 });
    }

    const supaUser = await userRes.json();
    const email = (supaUser.email || '').trim().toLowerCase();
    const fullName =
      supaUser.user_metadata?.full_name ||
      supaUser.user_metadata?.name ||
      email.split('@')[0] ||
      'Cafe Owner';

    if (!email) {
      return NextResponse.json({ error: 'Google account did not provide an email.' }, { status: 400 });
    }

    // Check if profile already exists
    const existingRes = await query(
      `SELECT id, full_name, email, role, is_active, tenant_id
       FROM profiles
       WHERE lower(email) = lower($1)
       LIMIT 1`,
      [email]
    );

    if (existingRes.rows.length > 0) {
      const user = existingRes.rows[0];
      if (!user.is_active) {
        return NextResponse.json(
          { error: 'This account has been deactivated. Please contact support.' },
          { status: 403 }
        );
      }

      await createSession({
        id: user.id,
        email: user.email,
        role: user.role,
        tenant_id: user.tenant_id,
        full_name: user.full_name,
      });

      return NextResponse.json({ success: true, redirect: '/dashboard' });
    }

    // New user: check if 14-day free trial is enabled
    const trialRes = await query(
      `SELECT value FROM platform_settings WHERE key = 'free_trial_enabled' LIMIT 1`
    ).catch(() => ({ rows: [] as any[] }));
    const trialVal = trialRes.rows[0]?.value;
    const freeTrialEnabled = trialVal === undefined ? true : Boolean(trialVal);

    if (!freeTrialEnabled) {
      return NextResponse.json(
        {
          needsPayment: true,
          error: 'No account found for this Google email. Please purchase a plan first.',
        },
        { status: 402 }
      );
    }

    // Auto-provision cafe tenant with 14-day trial
    const cafeName = `${fullName.split(' ')[0]}'s Cafe`;
    let baseSlug = cafeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!baseSlug) baseSlug = 'cafe';

    let finalSlug = baseSlug;
    let suffix = 1;
    while (true) {
      const slugCheck = await query(`SELECT id FROM tenants WHERE slug = $1 LIMIT 1`, [finalSlug]);
      if (slugCheck.rows.length === 0) break;
      suffix++;
      finalSlug = `${baseSlug}-${suffix}`;
    }

    const tenantRes = await query(
      `INSERT INTO tenants (
        name, slug, plan, subscription_status, trial_ends_at, is_active, max_outlets, max_staff, contact_email
      ) VALUES ($1, $2, 'pro'::subscription_plan, 'active', now() + INTERVAL '14 days', true, 1, 5, $3)
      RETURNING id`,
      [cafeName, finalSlug, email]
    );
    const tenantId = tenantRes.rows[0].id;

    const profileRes = await query(
      `INSERT INTO profiles (
        full_name, email, role, is_active, tenant_id
      ) VALUES ($1, $2, 'super_admin', true, $3)
      RETURNING id, full_name, email, role, tenant_id`,
      [fullName, email, tenantId]
    );
    const newUser = profileRes.rows[0];

    await query(`UPDATE tenants SET owner_id = $1 WHERE id = $2`, [newUser.id, tenantId]);

    await query(
      `INSERT INTO cafe_settings (
        tenant_id, cafe_name, email, currency, currency_code, tax_type, default_cgst_rate, default_sgst_rate
      ) VALUES ($1, $2, $3, '₹', 'INR', 'GST', 2.5, 2.5)
      ON CONFLICT DO NOTHING`,
      [tenantId, cafeName, email]
    );

    await createSession({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      tenant_id: newUser.tenant_id,
      full_name: newUser.full_name,
    });

    return NextResponse.json({ success: true, redirect: '/dashboard' });
  } catch (err: any) {
    console.error('POST /api/auth/google error:', err);
    return NextResponse.json({ error: err.message || 'Google login failed' }, { status: 500 });
  }
}
