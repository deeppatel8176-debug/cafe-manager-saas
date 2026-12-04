import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.tenant_id) {
      return NextResponse.json({ announcements: [] });
    }

    const tenantRes = await query(
      `SELECT plan::text as plan, subscription_status, is_active FROM tenants WHERE id = $1 LIMIT 1`,
      [session.tenant_id]
    ).catch(() => ({ rows: [] as any[] }));

    const tenant = tenantRes.rows[0];

    const res = await query(`
      SELECT id, title, message, type, target_audience, created_at, expires_at
      FROM platform_announcements
      WHERE is_active = true
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at DESC
      LIMIT 15
    `).catch(() => ({ rows: [] as any[] }));

    const announcements = (res.rows || []).filter((a) => {
      const target = a.target_audience || 'all';
      if (target === 'all') return true;
      if (!tenant) return false;
      if (target === 'active') {
        return tenant.is_active && tenant.plan !== 'trial' && tenant.subscription_status === 'active';
      }
      if (target === 'trial') {
        return tenant.plan === 'trial' || tenant.subscription_status === 'trialing';
      }
      return tenant.plan === target;
    });

    return NextResponse.json({ announcements });
  } catch (err) {
    console.error('GET /api/announcements error:', err);
    return NextResponse.json({ announcements: [] });
  }
}
