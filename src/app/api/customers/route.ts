import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));
    const phone = searchParams.get('phone');

    if (!tenantId) {
      return NextResponse.json({ customers: [] });
    }

    if (phone) {
      const clean = phone.replace(/\D/g, '');
      const res = await query(
        `SELECT * FROM customers WHERE tenant_id = $1 AND phone ILIKE $2 LIMIT 10`,
        [tenantId, `%${clean}%`]
      );
      return NextResponse.json({ customers: res.rows || [] });
    }

    const res = await query(
      `SELECT * FROM customers WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [tenantId]
    );

    return NextResponse.json({ customers: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/customers error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, name, email, address, dob, loyalty_points, tenant_id } = body;
    const resolvedTenantId = await resolveTenantId(tenant_id);

    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!phone) {
      return NextResponse.json({ error: 'Phone is required' }, { status: 400 });
    }

    const rawDigits = String(phone).replace(/\D/g, '');
    const cleanPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
    const safeName = String(name || '').trim() || 'Valued Guest';

    const res = await query(
      `
      INSERT INTO customers (
        phone,
        name,
        email,
        address,
        dob,
        loyalty_points,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (tenant_id, phone) DO UPDATE SET
        name = CASE WHEN EXCLUDED.name = 'Valued Guest' AND customers.name IS NOT NULL AND customers.name <> '' THEN customers.name ELSE EXCLUDED.name END,
        email = COALESCE(EXCLUDED.email, customers.email),
        address = COALESCE(EXCLUDED.address, customers.address),
        dob = COALESCE(EXCLUDED.dob, customers.dob),
        loyalty_points = EXCLUDED.loyalty_points,
        updated_at = now()
      RETURNING *;
    `,
      [
        cleanPhone,
        safeName,
        email ? email.trim() : null,
        address ? address.trim() : null,
        dob || null,
        typeof loyalty_points === 'number' ? loyalty_points : 0,
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ customer: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/customers error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Missing or invalid customer ID' }, { status: 400 });
    }

    await query(`DELETE FROM customers WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/customers error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
