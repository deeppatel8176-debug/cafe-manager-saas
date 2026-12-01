import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function resolveOrganization(tenantId: string) {
  const currentRes = await query(
    `SELECT id, name, slug, owner_id, plan, subscription_status, trial_ends_at, is_active, max_outlets, max_staff, parent_tenant_id
     FROM tenants WHERE id = $1 LIMIT 1`,
    [tenantId]
  );
  const currentTenant = currentRes.rows[0];
  if (!currentTenant) return null;

  const rootTenantId: string = currentTenant.parent_tenant_id || currentTenant.id;
  let rootTenant = currentTenant;

  if (rootTenantId !== currentTenant.id) {
    const rootRes = await query(
      `SELECT id, name, slug, owner_id, plan, subscription_status, trial_ends_at, is_active, max_outlets, max_staff, parent_tenant_id
       FROM tenants WHERE id = $1 LIMIT 1`,
      [rootTenantId]
    );
    if (rootRes.rows[0]) {
      rootTenant = rootRes.rows[0];
    }
  }

  return { currentTenant, rootTenant, rootTenantId };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const org = await resolveOrganization(session.tenant_id);
    if (!org) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const { rootTenant, rootTenantId } = org;
    const maxOutlets = Number(rootTenant.max_outlets) || (rootTenant.plan === 'enterprise' ? 4 : 1);

    const outletsRes = await query(
      `SELECT
        t.id,
        t.name,
        t.slug,
        t.plan,
        t.is_active,
        t.parent_tenant_id,
        t.contact_email,
        t.contact_phone,
        t.created_at,
        (SELECT COUNT(*)::int FROM cafe_tables tab WHERE tab.tenant_id = t.id) AS total_tables,
        (SELECT COUNT(*)::int FROM orders o WHERE o.tenant_id = t.id) AS total_orders,
        p.id AS login_id,
        p.full_name AS login_name,
        p.email AS login_email,
        p.username AS login_username,
        p.is_active AS login_active
      FROM tenants t
      LEFT JOIN LATERAL (
        SELECT id, full_name, email, username, is_active
        FROM profiles
        WHERE tenant_id = t.id
        ORDER BY created_at ASC
        LIMIT 1
      ) p ON true
      WHERE t.id = $1 OR t.parent_tenant_id = $1
      ORDER BY (t.parent_tenant_id IS NOT NULL) ASC, t.created_at ASC`,
      [rootTenantId]
    );

    return NextResponse.json({
      outlets: outletsRes.rows,
      currentTenantId: session.tenant_id,
      rootTenantId,
      plan: rootTenant.plan,
      maxOutlets,
    });
  } catch (err: any) {
    console.error('GET /api/outlets error:', err);
    return NextResponse.json({ error: err.message || 'Failed to load outlets' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role !== 'super_admin' && session.role !== 'manager') {
      return NextResponse.json({ error: 'Only admins or managers can create outlets.' }, { status: 403 });
    }

    const org = await resolveOrganization(session.tenant_id);
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const { rootTenant, rootTenantId } = org;

    if (rootTenant.plan !== 'enterprise') {
      return NextResponse.json(
        { error: 'Multi-Outlet Logins are available only on the Multi-Outlet Chain (Enterprise) plan.' },
        { status: 403 }
      );
    }

    const maxOutlets = Number(rootTenant.max_outlets) || 4;
    const countRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM tenants WHERE id = $1 OR parent_tenant_id = $1`,
      [rootTenantId]
    );
    const currentCount = Number(countRes.rows[0]?.cnt) || 1;

    if (currentCount >= maxOutlets) {
      return NextResponse.json(
        { error: `Outlet limit reached (${currentCount}/${maxOutlets}). Upgrade or contact support for more outlets.` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const outletName = (body.outletName || '').trim();
    const managerName = (body.managerName || '').trim() || outletName;
    const email = (body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const phone = (body.phone || '').trim();
    const address = (body.address || '').trim();

    if (!outletName || !email || !password) {
      return NextResponse.json(
        { error: 'Outlet name, login email, and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const existingUser = await query(
      `SELECT id FROM profiles WHERE lower(email) = lower($1) LIMIT 1`,
      [email]
    );
    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'A login account with this email already exists. Use a different email for this outlet.' },
        { status: 409 }
      );
    }

    // Generate unique slug
    let baseSlug = outletName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!baseSlug) baseSlug = 'outlet';

    let finalSlug = baseSlug;
    let suffix = 1;
    while (true) {
      const slugCheck = await query(`SELECT id FROM tenants WHERE slug = $1 LIMIT 1`, [finalSlug]);
      if (slugCheck.rows.length === 0) break;
      suffix++;
      finalSlug = `${baseSlug}-${suffix}`;
    }

    // Create child outlet tenant
    const tenantRes = await query(
      `INSERT INTO tenants (
        name,
        slug,
        owner_id,
        parent_tenant_id,
        plan,
        subscription_status,
        trial_ends_at,
        is_active,
        max_outlets,
        max_staff,
        contact_email,
        contact_phone
      ) VALUES ($1, $2, $3, $4, 'enterprise'::subscription_plan, $5, $6, true, $7, $8, $9, $10)
      RETURNING id, name, slug, is_active, created_at`,
      [
        outletName,
        finalSlug,
        rootTenant.owner_id,
        rootTenantId,
        rootTenant.subscription_status || 'active',
        rootTenant.trial_ends_at,
        maxOutlets,
        Number(rootTenant.max_staff) || 999,
        email,
        phone,
      ]
    );
    const newOutlet = tenantRes.rows[0];

    // Create default cafe_settings for the outlet
    await query(
      `INSERT INTO cafe_settings (
        tenant_id,
        cafe_name,
        address,
        phone,
        email,
        currency,
        currency_code,
        tax_type,
        default_cgst_rate,
        default_sgst_rate
      ) VALUES ($1, $2, $3, $4, $5, '₹', 'INR', 'GST', 2.5, 2.5)
      ON CONFLICT DO NOTHING`,
      [newOutlet.id, outletName, address, phone, email]
    );

    // Create dedicated login profile for this outlet
    await query(
      `INSERT INTO profiles (
        full_name,
        email,
        phone,
        role,
        is_active,
        tenant_id,
        password_hash
      ) VALUES ($1, $2, $3, 'super_admin', true, $4, crypt($5, gen_salt('bf', 10)))`,
      [managerName, email, phone, newOutlet.id, password]
    );

    return NextResponse.json({ success: true, outlet: newOutlet }, { status: 201 });
  } catch (err: any) {
    console.error('POST /api/outlets error:', err);
    return NextResponse.json({ error: err.message || 'Failed to create outlet' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role !== 'super_admin' && session.role !== 'manager') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const org = await resolveOrganization(session.tenant_id);
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const body = await req.json();
    const outletId = body.outletId as string;
    if (!outletId) {
      return NextResponse.json({ error: 'outletId is required' }, { status: 400 });
    }

    // Verify outlet belongs to same org
    const targetRes = await query(
      `SELECT id, parent_tenant_id FROM tenants WHERE id = $1 AND (id = $2 OR parent_tenant_id = $2) LIMIT 1`,
      [outletId, org.rootTenantId]
    );
    if (targetRes.rows.length === 0) {
      return NextResponse.json({ error: 'Outlet not found in your organization' }, { status: 404 });
    }

    if (typeof body.isActive === 'boolean') {
      await query(`UPDATE tenants SET is_active = $1, updated_at = NOW() WHERE id = $2`, [
        body.isActive,
        outletId,
      ]);
      await query(`UPDATE profiles SET is_active = $1, updated_at = NOW() WHERE tenant_id = $2`, [
        body.isActive,
        outletId,
      ]);
    }

    if (body.newPassword) {
      if (String(body.newPassword).length < 6) {
        return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
      }
      await query(
        `UPDATE profiles SET password_hash = crypt($1, gen_salt('bf', 10)), updated_at = NOW()
         WHERE id = (SELECT id FROM profiles WHERE tenant_id = $2 ORDER BY created_at ASC LIMIT 1)`,
        [String(body.newPassword), outletId]
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('PATCH /api/outlets error:', err);
    return NextResponse.json({ error: err.message || 'Failed to update outlet' }, { status: 500 });
  }
}
