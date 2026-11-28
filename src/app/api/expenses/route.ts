import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));

    if (!tenantId) {
      return NextResponse.json({ expenses: [] });
    }

    const res = await query(
      `SELECT * FROM expenses WHERE tenant_id = $1 ORDER BY expense_date DESC, created_at DESC`,
      [tenantId]
    );

    return NextResponse.json({ expenses: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/expenses error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, amount, category, payment_method, paid_to, notes, expense_date, tenant_id } = body;
    const resolvedTenantId = await resolveTenantId(tenant_id);

    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: 'Expense title is required' }, { status: 400 });
    }

    const res = await query(
      `
      INSERT INTO expenses (
        title,
        amount,
        category,
        payment_method,
        paid_to,
        notes,
        expense_date,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `,
      [
        title,
        Number(amount) || 0,
        category || 'other',
        payment_method || 'cash',
        paid_to ? String(paid_to) : null,
        notes || null,
        expense_date || new Date().toISOString().split('T')[0],
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ expense: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/expenses error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Missing or invalid expense ID' }, { status: 400 });
    }

    await query(`DELETE FROM expenses WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/expenses error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
