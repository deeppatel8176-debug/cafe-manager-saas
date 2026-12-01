import { NextRequest, NextResponse } from 'next/server';
import { getSession, createSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { outletId } = await req.json();
    if (!outletId) {
      return NextResponse.json({ error: 'outletId is required' }, { status: 400 });
    }

    // Resolve root tenant of current session
    const currentRes = await query(
      `SELECT id, parent_tenant_id, plan FROM tenants WHERE id = $1 LIMIT 1`,
      [session.tenant_id]
    );
    const current = currentRes.rows[0];
    if (!current) {
      return NextResponse.json({ error: 'Current tenant not found' }, { status: 404 });
    }

    const rootTenantId = current.parent_tenant_id || current.id;

    // Verify target outlet belongs to the same organization
    const targetRes = await query(
      `SELECT id, name, is_active FROM tenants WHERE id = $1 AND (id = $2 OR parent_tenant_id = $2) LIMIT 1`,
      [outletId, rootTenantId]
    );
    const target = targetRes.rows[0];

    if (!target) {
      return NextResponse.json({ error: 'Outlet not found in your organization' }, { status: 403 });
    }

    if (!target.is_active) {
      return NextResponse.json({ error: 'This outlet is currently deactivated.' }, { status: 403 });
    }

    // Re-issue session cookie scoped to the target outlet
    await createSession({
      id: session.id,
      email: session.email,
      role: session.role,
      tenant_id: target.id,
      full_name: session.full_name,
    });

    return NextResponse.json({ success: true, tenantId: target.id, outletName: target.name });
  } catch (err: any) {
    console.error('POST /api/outlets/switch error:', err);
    return NextResponse.json({ error: err.message || 'Failed to switch outlet' }, { status: 500 });
  }
}
