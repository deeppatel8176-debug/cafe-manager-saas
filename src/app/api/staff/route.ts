import { NextRequest, NextResponse } from 'next/server';
import { getSession, resolveTenantId } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

const ALLOWED_STAFF_ROLES = ['manager', 'cashier', 'kitchen_staff', 'waiter'] as const;

function getRoleLimit(plan: string | null | undefined, role: string): number {
  const normalizedPlan = (plan || 'starter').toLowerCase();
  if (role === 'waiter') {
    if (normalizedPlan === 'enterprise') return 999;
    if (normalizedPlan === 'pro') return 5;
    return 2; // starter / basic
  }
  if (role === 'cashier' || role === 'kitchen_staff' || role === 'manager') {
    return 1;
  }
  return 1;
}

async function requireSubscriberAdmin() {
  const session = await getSession();
  if (!session?.id) {
    return { error: 'Unauthorized', status: 401 as const };
  }
  const profileRes = await query(
    `SELECT id, role, tenant_id, is_active FROM profiles WHERE id = $1 LIMIT 1`,
    [session.id]
  );
  const actor = profileRes.rows[0];
  if (!actor || !actor.is_active) {
    return { error: 'Account inactive', status: 403 as const };
  }
  if (actor.role !== 'super_admin' && actor.role !== 'manager') {
    return { error: 'Only the cafe owner or manager can manage staff logins.', status: 403 as const };
  }
  const tenantId = actor.tenant_id || (await resolveTenantId());
  if (!tenantId) {
    return { error: 'Tenant not found', status: 400 as const };
  }
  return { actor, tenantId };
}

export async function GET() {
  try {
    const auth = await requireSubscriberAdmin();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const res = await query(
      `SELECT id, full_name, email, phone, role, is_active, pin_code, created_at
       FROM profiles
       WHERE tenant_id = $1
       ORDER BY created_at ASC`,
      [auth.tenantId]
    );

    return NextResponse.json({ staff: res.rows });
  } catch (err: any) {
    console.error('Error fetching staff:', err);
    return NextResponse.json({ error: err.message || 'Failed to fetch staff' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireSubscriberAdmin();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();
    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const pinCode = String(body.pin_code || '').trim();
    const role = String(body.role || 'waiter').trim();

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: 'Full name, login email/username, and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_STAFF_ROLES.includes(role as any)) {
      return NextResponse.json({ error: 'Invalid staff role selected.' }, { status: 400 });
    }

    // Check per-role plan limit (Starter: 2 waiters; Pro: 5 waiters; Cashier/Kitchen/Manager: 1 each)
    const tenantRes = await query(
      `SELECT plan FROM tenants WHERE id = $1 LIMIT 1`,
      [auth.tenantId]
    );
    const plan = tenantRes.rows[0]?.plan || 'starter';
    const roleLimit = getRoleLimit(plan, role);
    const roleCountRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM profiles WHERE tenant_id = $1 AND role = $2::user_role`,
      [auth.tenantId, role]
    );
    const currentRoleCount = Number(roleCountRes.rows[0]?.cnt) || 0;
    if (currentRoleCount >= roleLimit) {
      const roleLabel =
        role === 'waiter'
          ? 'Waiter'
          : role === 'kitchen_staff'
          ? 'Kitchen Chef'
          : role === 'manager'
          ? 'Store Manager'
          : 'Cashier';
      const upgradeHint =
        role === 'waiter' && plan === 'starter'
          ? ' Upgrade to Pro for up to 5 waiter logins.'
          : '';
      return NextResponse.json(
        { error: `${roleLabel} limit reached (${roleLimit} max on ${plan} plan).${upgradeHint}` },
        { status: 403 }
      );
    }

    // Check duplicate email or phone
    const dupRes = await query(
      `SELECT id FROM profiles WHERE lower(email) = lower($1) OR ($2 <> '' AND phone = $2) LIMIT 1`,
      [email, phone]
    );
    if (dupRes.rows.length > 0) {
      return NextResponse.json(
        { error: 'A user with this email or phone already exists.' },
        { status: 409 }
      );
    }

    const insertRes = await query(
      `INSERT INTO profiles (full_name, email, phone, role, is_active, pin_code, tenant_id, password_hash)
       VALUES ($1, $2, $3, $4::user_role, true, $5, $6, crypt($7, gen_salt('bf')))
       RETURNING id, full_name, email, phone, role, is_active, pin_code, created_at`,
      [fullName, email, phone || null, role, pinCode || null, auth.tenantId, password]
    );

    return NextResponse.json({ staff: insertRes.rows[0] }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating staff:', err);
    return NextResponse.json({ error: err.message || 'Failed to create staff' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireSubscriberAdmin();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Staff ID is required.' }, { status: 400 });
    }

    const targetRes = await query(
      `SELECT id, role, is_active FROM profiles WHERE id = $1 AND tenant_id = $2 LIMIT 1`,
      [id, auth.tenantId]
    );
    if (targetRes.rows.length === 0) {
      return NextResponse.json({ error: 'Staff member not found.' }, { status: 404 });
    }

    if (id === auth.actor.id && body.is_active === false) {
      return NextResponse.json({ error: 'You cannot deactivate your own account.' }, { status: 400 });
    }

    const updates: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (body.role !== undefined) {
      const nextRole = String(body.role);
      if (targetRes.rows[0].role === 'super_admin' && id === auth.actor.id && nextRole !== 'super_admin') {
        return NextResponse.json({ error: 'You cannot demote your own owner role.' }, { status: 400 });
      }
      if (![...ALLOWED_STAFF_ROLES, 'super_admin'].includes(nextRole)) {
        return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
      }
      if (nextRole !== targetRes.rows[0].role && nextRole !== 'super_admin') {
        const tenantRes = await query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [auth.tenantId]);
        const plan = tenantRes.rows[0]?.plan || 'starter';
        const roleLimit = getRoleLimit(plan, nextRole);
        const roleCountRes = await query(
          `SELECT COUNT(*)::int AS cnt FROM profiles WHERE tenant_id = $1 AND role = $2::user_role AND id <> $3`,
          [auth.tenantId, nextRole, id]
        );
        if ((Number(roleCountRes.rows[0]?.cnt) || 0) >= roleLimit) {
          return NextResponse.json(
            { error: `Limit reached for ${nextRole.replace('_', ' ')} (${roleLimit} max on ${plan} plan).` },
            { status: 403 }
          );
        }
      }
      updates.push(`role = $${idx++}::user_role`);
      params.push(nextRole);
    }

    if (typeof body.is_active === 'boolean') {
      updates.push(`is_active = $${idx++}`);
      params.push(body.is_active);
    }

    if (body.pin_code !== undefined) {
      updates.push(`pin_code = $${idx++}`);
      params.push(String(body.pin_code || '').trim() || null);
    }

    if (body.password && String(body.password).length >= 6) {
      updates.push(`password_hash = crypt($${idx++}, gen_salt('bf'))`);
      params.push(String(body.password));
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No valid fields to update.' }, { status: 400 });
    }

    params.push(id, auth.tenantId);
    const updated = await query(
      `UPDATE profiles SET ${updates.join(', ')}, updated_at = timezone('utc'::text, now())
       WHERE id = $${idx++} AND tenant_id = $${idx}
       RETURNING id, full_name, email, phone, role, is_active, pin_code, created_at`,
      params
    );

    return NextResponse.json({ staff: updated.rows[0] });
  } catch (err: any) {
    console.error('Error updating staff:', err);
    return NextResponse.json({ error: err.message || 'Failed to update staff' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireSubscriberAdmin();
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Staff ID is required.' }, { status: 400 });
    }

    if (id === auth.actor.id) {
      return NextResponse.json({ error: 'You cannot delete your own account.' }, { status: 400 });
    }

    const del = await query(
      `DELETE FROM profiles WHERE id = $1 AND tenant_id = $2 AND role <> 'super_admin' RETURNING id`,
      [id, auth.tenantId]
    );

    if (del.rows.length === 0) {
      return NextResponse.json({ error: 'Staff member not found or cannot delete owner.' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Error deleting staff:', err);
    return NextResponse.json({ error: err.message || 'Failed to delete staff' }, { status: 500 });
  }
}
