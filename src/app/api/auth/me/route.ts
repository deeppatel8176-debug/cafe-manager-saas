import { NextResponse } from 'next/server';
import { deleteSession, getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();

    if (!session?.id) {
      // Return demo tenant/profile if not logged in (never leak random recent customer tenant)
      const demoProfile = await query(
        `SELECT p.id, p.full_name, p.email, p.phone, p.role, p.is_active, p.tenant_id
         FROM profiles p
         JOIN tenants t ON t.id = p.tenant_id
         WHERE t.slug = 'demo-cafe'
         ORDER BY p.created_at ASC LIMIT 1`
      );
      if (demoProfile.rows.length > 0) {
        const p = demoProfile.rows[0];
        const tenant = await query(`SELECT * FROM tenants WHERE id = $1 LIMIT 1`, [p.tenant_id]);
        const settings = await query(`SELECT * FROM cafe_settings WHERE tenant_id = $1 LIMIT 1`, [p.tenant_id]);
        return NextResponse.json({
          profile: p,
          tenant: tenant.rows[0] || null,
          settings: settings.rows[0] || null,
        });
      }
      return NextResponse.json({ profile: null, tenant: null, settings: null });
    }

    // Fetch user's profile and settings from DB
    const profileRes = await query(
      `SELECT id, full_name, email, phone, role, is_active, tenant_id,
              (password_hash IS NOT NULL AND password_hash <> '') AS has_password
       FROM profiles WHERE id = $1 LIMIT 1`,
      [session.id]
    );

    const profile = profileRes.rows[0] || null;
    const tenantId = profile?.tenant_id || session.tenant_id;

    const tenantRes = tenantId
      ? await query(`SELECT * FROM tenants WHERE id = $1 LIMIT 1`, [tenantId])
      : { rows: [] as any[] };
    const tenant = tenantRes.rows[0] || null;

    if (!profile || !tenant) {
      await deleteSession();
      return NextResponse.json(
        {
          deleted: true,
          error: 'Your cafe account no longer exists.',
        },
        { status: 403 }
      );
    }

    if (profile.is_active === false || tenant.is_active === false) {
      await deleteSession();
      return NextResponse.json(
        {
          suspended: true,
          error: 'This cafe account has been suspended. Please contact support.',
        },
        { status: 403 }
      );
    }

    const settingsRes = await query(`SELECT * FROM cafe_settings WHERE tenant_id = $1 LIMIT 1`, [tenantId]);

    let staffRows = profile ? [profile] : [];
    if (profile && (profile.role === 'super_admin' || profile.role === 'manager')) {
      const staffRes = await query(
        `SELECT id, full_name, email, phone, role, is_active, pin_code, created_at
         FROM profiles WHERE tenant_id = $1 ORDER BY created_at ASC`,
        [tenantId]
      );
      if (staffRes.rows.length > 0) {
        staffRows = staffRes.rows;
      }
    }

    return NextResponse.json({
      profile,
      tenant,
      settings: settingsRes.rows[0] || null,
      staff: staffRows,
    });
  } catch (err: any) {
    console.error('Error in /api/auth/me:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
