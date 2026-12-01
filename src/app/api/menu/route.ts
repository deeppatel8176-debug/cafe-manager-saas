import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));

    if (!tenantId) {
      return NextResponse.json({ menuItems: [], menu_items: [] });
    }

    const res = await query(
      `
      SELECT 
        m.*,
        row_to_json(c.*) as category
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      WHERE m.tenant_id = $1
      ORDER BY m.created_at DESC
    `,
      [tenantId]
    );

    const normalized = (res.rows || []).map((row) => ({
      ...row,
      base_price: Number(row.base_price) || 0,
      gst_rate: Number(row.gst_rate) || 5,
    }));

    return NextResponse.json({ menuItems: normalized, menu_items: normalized });
  } catch (err: any) {
    console.error('GET /api/menu error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      category_id,
      base_price,
      sku,
      description,
      is_veg,
      is_beverage,
      prep_time_minutes,
      gst_rate,
      is_available,
      tenant_id,
    } = body;

    const resolvedTenantId = await resolveTenantId(tenant_id);
    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!name) {
      return NextResponse.json({ error: 'Item name is required' }, { status: 400 });
    }

    // Resolve or create default category for tenant
    let validCatId = toValidUuidOrNull(category_id);
    if (!validCatId) {
      const catRes = await query(
        `SELECT id FROM categories WHERE tenant_id = $1 LIMIT 1`,
        [resolvedTenantId]
      );
      if (catRes.rows.length > 0) {
        validCatId = catRes.rows[0].id;
      } else {
        const newCat = await query(
          `
          INSERT INTO categories (name, slug, description, display_order, tenant_id)
          VALUES ('General Menu', $1, 'Standard items', 1, $2)
          RETURNING id;
        `,
          [`general-${Date.now()}`, resolvedTenantId]
        );
        validCatId = newCat.rows[0].id;
      }
    }

    const uniqueSku = sku ? `${sku}-${Date.now().toString().slice(-4)}` : `SKU-${Date.now().toString().slice(-6)}`;

    const res = await query(
      `
      INSERT INTO menu_items (
        name,
        category_id,
        base_price,
        sku,
        description,
        is_veg,
        is_beverage,
        prep_time_minutes,
        gst_rate,
        is_available,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (tenant_id, sku) DO UPDATE SET
        name = EXCLUDED.name,
        base_price = EXCLUDED.base_price,
        updated_at = now()
      RETURNING *;
    `,
      [
        name.trim(),
        validCatId,
        Number(base_price) || 0,
        uniqueSku,
        description || null,
        is_veg !== undefined ? is_veg : true,
        is_beverage !== undefined ? is_beverage : false,
        Number(prep_time_minutes) || 10,
        Number(gst_rate) || 5,
        is_available !== undefined ? is_available : true,
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ menuItem: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/menu error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, is_available, base_price, name, description, category_id, is_veg, is_beverage, prep_time_minutes } = body;
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Valid UUID required for update' }, { status: 400 });
    }

    const res = await query(
      `
      UPDATE menu_items
      SET
        is_available = COALESCE($1, is_available),
        base_price = COALESCE($2, base_price),
        name = COALESCE($3, name),
        description = COALESCE($4, description),
        category_id = COALESCE($5, category_id),
        is_veg = COALESCE($6, is_veg),
        is_beverage = COALESCE($7, is_beverage),
        prep_time_minutes = COALESCE($8, prep_time_minutes),
        updated_at = now()
      WHERE id = $9
      RETURNING *;
    `,
      [
        is_available,
        base_price !== undefined ? Number(base_price) : null,
        name,
        description,
        toValidUuidOrNull(category_id),
        is_veg,
        is_beverage,
        prep_time_minutes !== undefined ? Number(prep_time_minutes) : null,
        validId,
      ]
    );

    return NextResponse.json({ menuItem: res.rows[0] });
  } catch (err: any) {
    console.error('PATCH /api/menu error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) return NextResponse.json({ error: 'Valid UUID required' }, { status: 400 });

    await query(`DELETE FROM menu_items WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/menu error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
