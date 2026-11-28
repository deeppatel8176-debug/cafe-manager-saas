import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));

    if (!tenantId) {
      return NextResponse.json({ orders: [] });
    }

    const res = await query(
      `
      SELECT 
        o.*,
        COALESCE(
          (SELECT json_agg(oi.*) FROM order_items oi WHERE oi.order_id = o.id),
          '[]'::json
        ) as items,
        (SELECT row_to_json(t.*) FROM cafe_tables t WHERE t.id = o.table_id) as table,
        (SELECT row_to_json(c.*) FROM customers c WHERE c.id = o.customer_id) as customer
      FROM orders o
      WHERE o.tenant_id = $1
      ORDER BY o.created_at DESC
    `,
      [tenantId]
    );

    return NextResponse.json({ orders: res.rows || [] });
  } catch (err: any) {
    console.error('GET /api/orders error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      order_number,
      kot_number,
      order_type,
      table_id,
      customer_id,
      staff_id,
      order_status,
      payment_status,
      subtotal,
      discount_amount,
      tax_amount,
      cgst_amount,
      sgst_amount,
      round_off,
      total_amount,
      notes,
      items,
      customer,
      tenant_id,
    } = body;

    const resolvedTenantId = await resolveTenantId(tenant_id);
    if (!resolvedTenantId) {
      return NextResponse.json({ error: 'No active tenant found' }, { status: 400 });
    }

    // Resolve or upsert customer
    let validCustomerId = toValidUuidOrNull(customer_id);
    if (!validCustomerId && customer?.phone) {
      const cleanPhone = customer.phone.replace(/\D/g, '');
      if (cleanPhone.length >= 10) {
        const custRes = await query(
          `
          INSERT INTO customers (phone, name, tenant_id)
          VALUES ($1, $2, $3)
          ON CONFLICT (tenant_id, phone) DO UPDATE SET name = EXCLUDED.name, updated_at = now()
          RETURNING id;
        `,
          [cleanPhone, customer.name || 'Valued Guest', resolvedTenantId]
        );
        validCustomerId = custRes.rows[0]?.id;
      }
    }

    // Order number
    let finalOrderNumber = order_number || `INV-${Date.now().toString().slice(-4)}`;
    const checkOrder = await query(
      `SELECT id FROM orders WHERE tenant_id = $1 AND order_number = $2 LIMIT 1`,
      [resolvedTenantId, finalOrderNumber]
    );
    if (checkOrder.rows.length > 0) {
      finalOrderNumber = `INV-${Date.now().toString().slice(-6)}`;
    }

    // Check if unpaid active order already on table
    const validTableId = toValidUuidOrNull(table_id);
    if (validTableId) {
      const activeRes = await query(
        `
        SELECT id, subtotal, tax_amount, total_amount, notes
        FROM orders
        WHERE tenant_id = $1 AND table_id = $2 AND payment_status = 'unpaid'
          AND order_status NOT IN ('completed', 'cancelled')
        ORDER BY created_at DESC LIMIT 1;
      `,
        [resolvedTenantId, validTableId]
      );

      if (activeRes.rows.length > 0) {
        const active = activeRes.rows[0];
        const addSubtotal = Number(subtotal) || 0;
        const addTax = Number(tax_amount) || 0;
        const addTotal = Number(total_amount) || 0;

        await query(
          `
          UPDATE orders
          SET 
            subtotal = subtotal + $1,
            tax_amount = tax_amount + $2,
            cgst_amount = (tax_amount + $2) / 2,
            sgst_amount = (tax_amount + $2) / 2,
            total_amount = total_amount + $3,
            order_status = 'pending',
            updated_at = now()
          WHERE id = $4;
        `,
          [addSubtotal, addTax, addTotal, active.id]
        );

        if (items && Array.isArray(items)) {
          for (const i of items) {
            await query(
              `
              INSERT INTO order_items (
                order_id, menu_item_id, item_name, unit_price, quantity, subtotal, special_instructions, item_status
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending');
            `,
              [
                active.id,
                toValidUuidOrNull(i.menu_item_id),
                i.item_name,
                Number(i.unit_price) || 0,
                Number(i.quantity) || 1,
                Number(i.subtotal) || 0,
                i.special_instructions ? `[Add-on] ${i.special_instructions}` : '[Add-on]',
              ]
            );
          }
        }

        const fullRes = await query(
          `
          SELECT 
            o.*,
            COALESCE((SELECT json_agg(oi.*) FROM order_items oi WHERE oi.order_id = o.id), '[]'::json) as items,
            (SELECT row_to_json(t.*) FROM cafe_tables t WHERE t.id = o.table_id) as table,
            (SELECT row_to_json(c.*) FROM customers c WHERE c.id = o.customer_id) as customer
          FROM orders o WHERE o.id = $1;
        `,
          [active.id]
        );

        return NextResponse.json({ order: fullRes.rows[0], is_addon: true });
      }
    }

    // New Order
    const orderRes = await query(
      `
      INSERT INTO orders (
        order_number,
        kot_number,
        order_type,
        table_id,
        customer_id,
        staff_id,
        order_status,
        payment_status,
        subtotal,
        discount_amount,
        tax_amount,
        cgst_amount,
        sgst_amount,
        round_off,
        total_amount,
        notes,
        tenant_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *;
    `,
      [
        finalOrderNumber,
        kot_number || `KOT-${Date.now().toString().slice(-3)}`,
        order_type || 'dine_in',
        validTableId,
        validCustomerId,
        toValidUuidOrNull(staff_id),
        order_status || 'preparing',
        payment_status || 'unpaid',
        Number(subtotal) || 0,
        Number(discount_amount) || 0,
        Number(tax_amount) || 0,
        Number(cgst_amount) || 0,
        Number(sgst_amount) || 0,
        Number(round_off) || 0,
        Number(total_amount) || 0,
        notes || null,
        resolvedTenantId,
      ]
    );

    const newOrder = orderRes.rows[0];

    // Insert order items
    if (items && Array.isArray(items)) {
      for (const i of items) {
        await query(
          `
          INSERT INTO order_items (
            order_id, menu_item_id, item_name, unit_price, quantity, subtotal, special_instructions, item_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'preparing');
        `,
          [
            newOrder.id,
            toValidUuidOrNull(i.menu_item_id),
            i.item_name,
            Number(i.unit_price) || 0,
            Number(i.quantity) || 1,
            Number(i.subtotal) || 0,
            i.special_instructions || null,
          ]
        );
      }
    }

    // Mark table occupied
    if (validTableId) {
      await query(
        `UPDATE cafe_tables SET status = 'occupied', current_order_id = $1 WHERE id = $2`,
        [newOrder.id, validTableId]
      );
    }

    const fullOrderRes = await query(
      `
      SELECT 
        o.*,
        COALESCE((SELECT json_agg(oi.*) FROM order_items oi WHERE oi.order_id = o.id), '[]'::json) as items,
        (SELECT row_to_json(t.*) FROM cafe_tables t WHERE t.id = o.table_id) as table,
        (SELECT row_to_json(c.*) FROM customers c WHERE c.id = o.customer_id) as customer
      FROM orders o WHERE o.id = $1;
    `,
      [newOrder.id]
    );

    return NextResponse.json({ order: fullOrderRes.rows[0] });
  } catch (err: any) {
    console.error('POST /api/orders error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, order_number, order_status, payment_status, notes } = body;
    const validId = toValidUuidOrNull(id);

    let whereClause = 'id = $1';
    let param = validId;
    if (!validId) {
      if (order_number) {
        whereClause = 'order_number = $1';
        param = order_number;
      } else {
        return NextResponse.json({ error: 'Valid order ID or order_number required' }, { status: 400 });
      }
    }

    const res = await query(
      `
      UPDATE orders
      SET
        order_status = COALESCE($2, order_status),
        payment_status = COALESCE($3, payment_status),
        notes = COALESCE($4, notes),
        updated_at = now()
      WHERE ${whereClause}
      RETURNING *;
    `,
      [param, order_status, payment_status, notes]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const updated = res.rows[0];

    // If completed or cancelled, free the table
    if ((order_status === 'completed' || order_status === 'cancelled') && updated.table_id) {
      await query(
        `UPDATE cafe_tables SET status = 'available', current_order_id = NULL WHERE id = $1`,
        [updated.table_id]
      );
    }

    return NextResponse.json({ order: updated });
  } catch (err: any) {
    console.error('PATCH /api/orders error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
