import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));
    if (!tenantId) {
      return NextResponse.json({ categories: [] });
    }

    const res = await query(
      `SELECT * FROM categories WHERE tenant_id = $1 ORDER BY display_order ASC`,
      [tenantId]
    );

    return NextResponse.json({ categories: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/categories error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, slug, description, display_order, is_active, tenant_id } = body;
    const resolvedTenantId = await resolveTenantId(tenant_id);

    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const finalSlug = slug || `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const res = await query(
      `
      INSERT INTO categories (
        name,
        slug,
        description,
        display_order,
        is_active,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (tenant_id, slug) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        display_order = EXCLUDED.display_order,
        is_active = EXCLUDED.is_active,
        updated_at = now()
      RETURNING *;
    `,
      [
        name,
        finalSlug,
        description || null,
        Number(display_order) || 1,
        is_active !== undefined ? is_active : true,
        resolvedTenantId,
      ]
    );

    return NextResponse.json({ category: res.rows[0] });
  } catch (err: any) {
    console.error('POST /api/categories error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, name, slug, description, display_order, is_active } = body;
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Missing or invalid category ID' }, { status: 400 });
    }

    const res = await query(
      `
      UPDATE categories
      SET
        name = COALESCE($1, name),
        slug = COALESCE($2, slug),
        description = COALESCE($3, description),
        display_order = COALESCE($4, display_order),
        is_active = COALESCE($5, is_active),
        updated_at = now()
      WHERE id = $6
      RETURNING *;
    `,
      [name, slug, description, display_order !== undefined ? Number(display_order) : null, is_active, validId]
    );

    return NextResponse.json({ category: res.rows[0] });
  } catch (err: any) {
    console.error('PATCH /api/categories error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);

    if (!validId) {
      return NextResponse.json({ error: 'Missing or invalid category ID' }, { status: 400 });
    }

    await query(`DELETE FROM categories WHERE id = $1`, [validId]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/categories error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
