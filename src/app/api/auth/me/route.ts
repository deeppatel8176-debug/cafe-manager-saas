import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();

    if (!session?.id) {
      // Return default/fallback if not logged in
      const latestProfile = await query(
        `SELECT id, full_name, email, phone, role, is_active, tenant_id FROM profiles ORDER BY created_at DESC LIMIT 1`
      );
      if (latestProfile.rows.length > 0) {
        const p = latestProfile.rows[0];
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
      `SELECT id, full_name, email, phone, role, is_active, tenant_id FROM profiles WHERE id = $1 LIMIT 1`,
      [session.id]
    );

    const profile = profileRes.rows[0] || null;
    const tenantId = profile?.tenant_id || session.tenant_id;

    const tenantRes = await query(`SELECT * FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]);
    const settingsRes = await query(`SELECT * FROM cafe_settings WHERE tenant_id = $1 LIMIT 1`, [tenantId]);

    return NextResponse.json({
      profile,
      tenant: tenantRes.rows[0] || null,
      settings: settingsRes.rows[0] || null,
    });
  } catch (err: any) {
    console.error('Error in /api/auth/me:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
