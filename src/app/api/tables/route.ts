import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession, resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';
import { signTableQrToken, verifyTableQrToken } from '@/lib/auth/token';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));
    if (!tenantId) {
      return NextResponse.json({ tables: [] });
    }

    const tableParam = searchParams.get('table')?.trim() || '';
    const tokenParam = searchParams.get('token')?.trim() || '';
    const session = await getSession();

    // Public QR scan verification: require valid HMAC token for the exact table
    if (tableParam) {
      const isValid = await verifyTableQrToken(tenantId, tableParam, tokenParam);
      if (!isValid) {
        return NextResponse.json(
          { tables: [], verified: false, error: 'Invalid or tampered table QR code.' },
          { status: 403 }
        );
      }

      const res = await query(
        `SELECT * FROM cafe_tables WHERE tenant_id = $1 AND lower(table_number) = lower($2) LIMIT 1`,
        [tenantId, tableParam]
      );
      return NextResponse.json({ tables: res.rows || [], verified: true });
    }

    // Authenticated staff/owner: return all tables with their signed QR tokens
    if (!session?.id) {
      return NextResponse.json(
        { tables: [], verified: false, error: 'Please scan the QR code on your table.' },
        { status: 403 }
      );
    }

    const [res, tenantPlanRes] = await Promise.all([
      query(
        `SELECT * FROM cafe_tables WHERE tenant_id = $1 ORDER BY sort_order ASC, table_number ASC`,
        [tenantId]
      ),
      query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]),
    ]);

    const tenantPlan = String(tenantPlanRes.rows[0]?.plan || 'starter').toLowerCase();
    const planLimitRes = await query(
      `SELECT max_tables FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [tenantPlan]
    ).catch(() => ({ rows: [] as any[] }));
    const rawMaxTables = planLimitRes.rows[0]?.max_tables;
    const maxTables =
      rawMaxTables !== undefined && rawMaxTables !== null
        ? Number(rawMaxTables)
        : tenantPlan === 'starter'
        ? 10
        : 0;

    const tablesWithTokens = await Promise.all(
      (res.rows || []).map(async (row: any) => ({
        ...row,
        qr_token: await signTableQrToken(tenantId, String(row.table_number)),
      }))
    );

    return NextResponse.json({ tables: tablesWithTokens, maxTables, plan: tenantPlan });
  } catch (err: any) {
    console.error('GET /api/tables error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { table_number, section_name, capacity, status, sort_order, tenant_id } = body;
    const resolvedTenantId = await resolveTenantId(tenant_id);

    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!table_number) {
      return NextResponse.json({ error: 'Table number is required' }, { status: 400 });
    }

    // Check dynamic plan table limit from saas_pricing_plans (0 = unlimited)
    const tenantRes = await query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [resolvedTenantId]);
    const tenantPlan = String(tenantRes.rows[0]?.plan || 'starter').toLowerCase();

    const planRes = await query(
      `SELECT max_tables FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [tenantPlan]
    ).catch(() => ({ rows: [] as any[] }));

    const rawMaxTables = planRes.rows[0]?.max_tables;
    const maxTables =
      rawMaxTables !== undefined && rawMaxTables !== null
        ? Number(rawMaxTables)
        : tenantPlan === 'starter'
        ? 10
        : 0;

    if (maxTables > 0) {
      // Check if this table already exists (updating doesn't increase count)
      const existingTable = await query(
        `SELECT id FROM cafe_tables WHERE tenant_id = $1 AND lower(table_number) = lower($2) LIMIT 1`,
        [resolvedTenantId, String(table_number).trim()]
      );

      if (existingTable.rows.length === 0) {
        const countRes = await query(
          `SELECT COUNT(*)::int as count FROM cafe_tables WHERE tenant_id = $1`,
          [resolvedTenantId]
        );
        const currentCount = countRes.rows[0]?.count || 0;
        if (currentCount >= maxTables) {
          return NextResponse.json(
            {
              error: `Your ${tenantPlan.toUpperCase()} plan is limited to ${maxTables} tables. Please upgrade your plan to add more tables.`,
              limitReached: true,
              maxTables,
            },
            { status: 403 }
          );
        }
      }
    }

    const res = await query(
      `
      INSERT INTO cafe_tables (
        table_number,
        section_name,
        capacity,
        status,
        sort_order,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (tenant_id, table_number) DO UPDATE SET
        section_name = EXCLUDED.section_name,
        capacity = EXCLUDED.capacity,
        status = EXCLUDED.status,
        sort_order = EXCLUDED.sort_order,
        updated_at = now()
      RETURNING *;
    `,
      [
        String(table_number),
        section_name || 'Main Dining',
        Number(capacity) || 4,
        status || 'available',
        Number(sort_order) || 1,
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ table: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/tables error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, status, current_order_id } = body;
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Valid table UUID required' }, { status: 400 });
    }

    const res = await query(
      `
      UPDATE cafe_tables
      SET
        status = COALESCE($1, status),
        current_order_id = $2,
        updated_at = now()
      WHERE id = $3
      RETURNING *;
    `,
      [status, toValidUuidOrNull(current_order_id), validId]
    );

    return NextResponse.json({ table: res.rows[0] });
  } catch (err: any) {
    console.error('PATCH /api/tables error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Missing or invalid table ID' }, { status: 400 });
    }

    await query(`DELETE FROM cafe_tables WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/tables error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
