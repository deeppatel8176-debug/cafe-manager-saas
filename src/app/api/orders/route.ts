import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession, resolveTenantId, toValidUuidOrNull } from '@/lib/auth/session';
import { verifyTableQrToken } from '@/lib/auth/token';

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

    // Ensure numeric fields are numbers in JSON
    const parsedOrders = (res.rows || []).map((ord: any) => {
      const subtotal = Number(ord.subtotal) || 0;
      let total_amount = Number(ord.total_amount) || 0;
      const items = ord.items || [];
      if (total_amount === 0 && items.length > 0) {
        total_amount = items.reduce((sum: number, it: any) => sum + (Number(it.subtotal) || (Number(it.unit_price) * Number(it.quantity)) || 0), 0);
      } else if (total_amount === 0 && subtotal > 0) {
        total_amount = subtotal;
      }
      return {
        ...ord,
        subtotal: subtotal || total_amount,
        tax_amount: Number(ord.tax_amount) || 0,
        cgst_amount: Number(ord.cgst_amount) || 0,
        sgst_amount: Number(ord.sgst_amount) || 0,
        round_off: Number(ord.round_off) || 0,
        total_amount,
      };
    });

    return NextResponse.json({ orders: parsedOrders });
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

    // For unauthenticated QR dine-in orders, require a valid HMAC-signed table QR token
    const session = await getSession();
    if (!session?.id && (order_type === 'dine_in' || !order_type)) {
      let tableNumForSig = String(body.table?.table_number || '').trim();
      const validTblUuid = toValidUuidOrNull(table_id);
      if (!tableNumForSig && validTblUuid) {
        const tRes = await query(
          `SELECT table_number FROM cafe_tables WHERE id = $1 AND tenant_id = $2 LIMIT 1`,
          [validTblUuid, resolvedTenantId]
        );
        tableNumForSig = tRes.rows[0]?.table_number || '';
      }
      const isValidQr = await verifyTableQrToken(
        resolvedTenantId,
        tableNumForSig,
        String(body.qr_token || '')
      );
      if (!isValidQr) {
        return NextResponse.json(
          { error: 'Invalid or tampered table QR code. Please scan the physical QR on your table.' },
          { status: 403 }
        );
      }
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

    // Calculate robust financial numbers
    let calcSubtotal = Number(subtotal) || Number(body.subTotal) || 0;
    if (calcSubtotal === 0 && items && Array.isArray(items)) {
      calcSubtotal = items.reduce(
        (sum: number, it: any) => sum + (Number(it.subtotal) || (Number(it.unit_price) * Number(it.quantity)) || 0),
        0
      );
    }

    let calcTax = Number(tax_amount) || Number(body.taxAmount) || 0;
    let calcTotal = Number(total_amount) || Number(body.totalAmount) || 0;
    if (calcTotal === 0) {
      calcTotal = calcSubtotal + calcTax;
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
          [calcSubtotal, calcTax, calcTotal, active.id]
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
                Number(i.subtotal) || (Number(i.unit_price) * Number(i.quantity)) || 0,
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
        calcSubtotal,
        Number(discount_amount) || 0,
        calcTax,
        Number(cgst_amount) || calcTax / 2,
        Number(sgst_amount) || calcTax / 2,
        Number(round_off) || 0,
        calcTotal,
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
            Number(i.subtotal) || (Number(i.unit_price) * Number(i.quantity)) || 0,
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
    const {
      id,
      order_number,
      kot_number,
      order_status,
      payment_status,
      payment_method,
      notes,
      subtotal,
      discount_amount,
      tax_amount,
      cgst_amount,
      sgst_amount,
      total_amount,
      customer_phone,
      customer_name,
    } = body;
    const validId = toValidUuidOrNull(id);

    let whereClause = 'id = $1';
    let param = validId;
    if (!validId) {
      if (kot_number) {
        whereClause = 'kot_number = $1';
        param = kot_number;
      } else if (order_number) {
        whereClause = 'order_number = $1';
        param = order_number;
      } else {
        return NextResponse.json({ error: 'Valid order ID, kot_number, or order_number required' }, { status: 400 });
      }
    }

    let linkedCustomerId: string | null = null;
    if (customer_phone) {
      const rawDigits = String(customer_phone).replace(/\D/g, '');
      const cleanPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
      if (cleanPhone.length >= 10) {
        const orderTenantRes = await query(`SELECT tenant_id FROM orders WHERE ${whereClause} LIMIT 1`, [param]);
        const orderTenantId = orderTenantRes.rows[0]?.tenant_id;
        if (orderTenantId) {
          const custUpsert = await query(
            `INSERT INTO customers (phone, name, tenant_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (tenant_id, phone) DO UPDATE SET
               name = CASE WHEN EXCLUDED.name = 'Valued Guest' AND customers.name IS NOT NULL AND customers.name <> '' THEN customers.name ELSE EXCLUDED.name END,
               updated_at = now()
             RETURNING id`,
            [cleanPhone, String(customer_name || '').trim() || 'Valued Guest', orderTenantId]
          );
          linkedCustomerId = custUpsert.rows[0]?.id || null;
        }
      }
    }

    const res = await query(
      `
      UPDATE orders
      SET
        order_status = COALESCE($2, order_status),
        payment_status = COALESCE($3, payment_status),
        notes = COALESCE($4, notes),
        subtotal = COALESCE($5, subtotal),
        tax_amount = COALESCE($6, tax_amount),
        cgst_amount = COALESCE($7, cgst_amount),
        sgst_amount = COALESCE($8, sgst_amount),
        total_amount = COALESCE($9, total_amount),
        discount_amount = COALESCE($10, discount_amount),
        customer_id = COALESCE($11, customer_id),
        payment_method = COALESCE($12, payment_method),
        updated_at = now()
      WHERE ${whereClause}
      RETURNING *;
    `,
      [
        param,
        order_status,
        payment_status,
        notes,
        subtotal !== undefined ? Number(subtotal) : null,
        tax_amount !== undefined ? Number(tax_amount) : null,
        cgst_amount !== undefined ? Number(cgst_amount) : null,
        sgst_amount !== undefined ? Number(sgst_amount) : null,
        total_amount !== undefined ? Number(total_amount) : null,
        discount_amount !== undefined ? Number(discount_amount) : null,
        linkedCustomerId,
        payment_method ?? null,
      ]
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
