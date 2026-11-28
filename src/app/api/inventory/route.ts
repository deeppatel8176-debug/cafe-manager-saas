import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));

    if (!tenantId) {
      return NextResponse.json({ inventory: [] });
    }

    const res = await query(
      `SELECT * FROM inventory_items WHERE tenant_id = $1 ORDER BY name ASC`,
      [tenantId]
    );

    return NextResponse.json({ inventory: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/inventory error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      sku,
      category,
      unit,
      current_stock,
      min_stock_alert,
      cost_per_unit,
      supplier_name,
      tenant_id,
    } = body;

    const resolvedTenantId = await resolveTenantId(tenant_id);
    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!name) {
      return NextResponse.json({ error: 'Item name is required' }, { status: 400 });
    }

    const uniqueSku = sku ? `${sku}-${Date.now().toString().slice(-4)}` : `SKU-${Date.now().toString().slice(-6)}`;

    const res = await query(
      `
      INSERT INTO inventory_items (
        name,
        sku,
        category,
        unit,
        current_stock,
        min_stock_alert,
        cost_per_unit,
        supplier_name,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (tenant_id, sku) DO UPDATE SET
        name = EXCLUDED.name,
        current_stock = EXCLUDED.current_stock,
        cost_per_unit = EXCLUDED.cost_per_unit,
        updated_at = now()
      RETURNING *;
    `,
      [
        name,
        uniqueSku,
        category || 'Raw Materials',
        unit || 'kg',
        Number(current_stock) || 0,
        Number(min_stock_alert) || 5,
        Number(cost_per_unit) || 0,
        supplier_name || null,
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ item: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/inventory error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, current_stock, min_stock_alert, cost_per_unit } = body;
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Valid item UUID required' }, { status: 400 });
    }

    const res = await query(
      `
      UPDATE inventory_items
      SET
        current_stock = COALESCE($1, current_stock),
        min_stock_alert = COALESCE($2, min_stock_alert),
        cost_per_unit = COALESCE($3, cost_per_unit),
        updated_at = now()
      WHERE id = $4
      RETURNING *;
    `,
      [
        current_stock !== undefined ? Number(current_stock) : null,
        min_stock_alert !== undefined ? Number(min_stock_alert) : null,
        cost_per_unit !== undefined ? Number(cost_per_unit) : null,
        validId,
      ]
    );

    return NextResponse.json({ item: res.rows[0] });
  } catch (err: any) {
    console.error('PATCH /api/inventory error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Valid item ID required' }, { status: 400 });
    }

    await query(`DELETE FROM inventory_items WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/inventory error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
