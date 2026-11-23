import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*, items:order_items(*), table:cafe_tables!table_id(*), customer:customers(*)')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ orders: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function toValidUuidOrNull(val: any) {
  if (!val || typeof val !== 'string') return null;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(val) ? val : null;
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
    } = body;

    // Resolve or upsert customer to ensure a valid UUID
    let validCustomerId = toValidUuidOrNull(customer_id);
    if (!validCustomerId && customer?.phone) {
      const cleanPhone = customer.phone.replace(/\D/g, '');
      const { data: custRecord } = await supabaseAdmin
        .from('customers')
        .upsert(
          [
            {
              phone: cleanPhone,
              name: customer.name || 'Valued Guest',
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'phone' }
        )
        .select()
        .single();
      if (custRecord?.id) {
        validCustomerId = custRecord.id;
      }
    }

    // Resolve unique order_number
    let finalOrderNumber = order_number || `INV-${Date.now().toString().slice(-4)}`;
    const { data: existingOrder } = await supabaseAdmin
      .from('orders')
      .select('id')
      .eq('order_number', finalOrderNumber)
      .maybeSingle();

    if (existingOrder) {
      const { data: latest } = await supabaseAdmin
        .from('orders')
        .select('order_number')
        .order('created_at', { ascending: false })
        .limit(1);
      const digits = latest?.[0]?.order_number?.replace(/\D/g, '');
      const nextNum = digits ? parseInt(digits, 10) + 1 : 1003;
      finalOrderNumber = `INV-${nextNum}`;
    }

    // Check if an active unpaid order already exists on this table (Merge / Add-on workflow)
    const validTableId = toValidUuidOrNull(table_id);
    let activeExistingOrder: any = null;

    if (validTableId) {
      const { data: foundActive } = await supabaseAdmin
        .from('orders')
        .select('*, items:order_items(*)')
        .eq('table_id', validTableId)
        .eq('payment_status', 'unpaid')
        .not('order_status', 'in', '("completed","cancelled")')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (foundActive) {
        activeExistingOrder = foundActive;
      }
    }

    // IF ACTIVE ORDER EXISTS ON THIS TABLE: APPEND ITEMS TO EXISTING ORDER (No duplicate order)
    if (activeExistingOrder) {
      const addSubtotal = Number(subtotal) || 0;
      const addTax = Number(tax_amount) || 0;
      const addTotal = Number(total_amount) || 0;

      const newSubtotal = (Number(activeExistingOrder.subtotal) || 0) + addSubtotal;
      const newTax = (Number(activeExistingOrder.tax_amount) || 0) + addTax;
      const newCgst = newTax / 2;
      const newSgst = newTax / 2;
      const newTotal = (Number(activeExistingOrder.total_amount) || 0) + addTotal;

      const updatedNotes = notes
        ? activeExistingOrder.notes
          ? `${activeExistingOrder.notes} | Add-on: ${notes}`
          : `Add-on: ${notes}`
        : activeExistingOrder.notes;

      // Update parent order totals and set status to 'pending' to alert cashier for new items approval
      await supabaseAdmin
        .from('orders')
        .update({
          subtotal: newSubtotal,
          tax_amount: newTax,
          cgst_amount: newCgst,
          sgst_amount: newSgst,
          total_amount: newTotal,
          notes: updatedNotes,
          order_status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', activeExistingOrder.id);

      // Insert new line items linked to existing order
      if (items && items.length > 0) {
        const lineItems = [];
        for (const i of items) {
          let validItemId = toValidUuidOrNull(i.menu_item_id);
          if (!validItemId) {
            const { data: found } = await supabaseAdmin
              .from('menu_items')
              .select('id')
              .ilike('name', i.item_name)
              .limit(1)
              .maybeSingle();
            if (found?.id) validItemId = found.id;
          }

          if (validItemId) {
            lineItems.push({
              order_id: activeExistingOrder.id,
              menu_item_id: validItemId,
              variant_id: toValidUuidOrNull(i.variant_id),
              item_name: i.item_name,
              variant_name: i.variant_name || null,
              unit_price: Number(i.unit_price) || 0,
              quantity: Number(i.quantity) || 1,
              subtotal: Number(i.subtotal) || 0,
              special_instructions: i.special_instructions ? `[Add-on] ${i.special_instructions}` : '[Add-on]',
              item_status: 'pending',
            });
          }
        }

        if (lineItems.length > 0) {
          await supabaseAdmin.from('order_items').insert(lineItems);
        }
      }

      // Return fully hydrated updated order
      const { data: fullOrder } = await supabaseAdmin
        .from('orders')
        .select('*, items:order_items(*), table:cafe_tables!table_id(*), customer:customers(*)')
        .eq('id', activeExistingOrder.id)
        .single();

      return NextResponse.json({ order: fullOrder || activeExistingOrder, is_addon: true });
    }

    // 1. Insert order for new table / fresh order
    const { data: orderData, error: orderErr } = await supabaseAdmin
      .from('orders')
      .insert([
        {
          order_number: finalOrderNumber,
          kot_number: kot_number || `KOT-${Date.now().toString().slice(-3)}`,
          order_type: order_type || 'dine_in',
          table_id: toValidUuidOrNull(table_id),
          customer_id: validCustomerId,
          staff_id: toValidUuidOrNull(staff_id),
          order_status: order_status || 'preparing',
          payment_status: payment_status || 'unpaid',
          subtotal: Number(subtotal) || 0,
          discount_amount: Number(discount_amount) || 0,
          tax_amount: Number(tax_amount) || 0,
          cgst_amount: Number(cgst_amount) || 0,
          sgst_amount: Number(sgst_amount) || 0,
          round_off: Number(round_off) || 0,
          total_amount: Number(total_amount) || 0,
          notes: notes || null,
        },
      ])
      .select()
      .single();

    if (orderErr) {
      return NextResponse.json({ error: orderErr.message }, { status: 400 });
    }

    // 2. Insert line items if present
    if (items && items.length > 0) {
      const lineItems = [];
      for (const i of items) {
        let validItemId = toValidUuidOrNull(i.menu_item_id);
        if (!validItemId) {
          const { data: found } = await supabaseAdmin
            .from('menu_items')
            .select('id')
            .ilike('name', i.item_name)
            .limit(1)
            .maybeSingle();
          if (found?.id) {
            validItemId = found.id;
          } else {
            // Auto-create menu item in Supabase so foreign key never fails
            const { data: firstCat } = await supabaseAdmin
              .from('categories')
              .select('id')
              .limit(1)
              .maybeSingle();
            let catId = firstCat?.id;
            if (!catId) {
              const { data: nc } = await supabaseAdmin
                .from('categories')
                .insert([{ name: 'General', slug: `general-${Date.now()}` }])
                .select('id')
                .single();
              catId = nc?.id;
            }
            const { data: createdItem } = await supabaseAdmin
              .from('menu_items')
              .insert([
                {
                  name: i.item_name,
                  category_id: catId,
                  base_price: Number(i.unit_price) || 100,
                  sku: `SKU-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`,
                },
              ])
              .select('id')
              .single();
            if (createdItem?.id) validItemId = createdItem.id;
          }
        }

        if (validItemId) {
          lineItems.push({
            order_id: orderData.id,
            menu_item_id: validItemId,
            variant_id: toValidUuidOrNull(i.variant_id),
            item_name: i.item_name,
            variant_name: i.variant_name || null,
            unit_price: Number(i.unit_price) || 0,
            quantity: Number(i.quantity) || 1,
            subtotal: Number(i.subtotal) || 0,
            special_instructions: i.special_instructions || null,
            item_status: 'preparing',
          });
        }
      }

      if (lineItems.length > 0) {
        await supabaseAdmin.from('order_items').insert(lineItems);
      }
    }

    // 3. If table attached, update table status to occupied
    if (table_id) {
      await supabaseAdmin
        .from('cafe_tables')
        .update({ status: 'occupied', current_order_id: orderData.id })
        .eq('id', table_id);
    }

    // 4. Return full hydrated order
    const { data: fullOrder } = await supabaseAdmin
      .from('orders')
      .select('*, items:order_items(*), table:cafe_tables!table_id(*), customer:customers(*)')
      .eq('id', orderData.id)
      .single();

    return NextResponse.json({ order: fullOrder || orderData });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, order_number, order_status, payment_status, notes, customer_phone, customer_name } = body;

    const updates: any = { updated_at: new Date().toISOString() };
    if (order_status) updates.order_status = order_status;
    if (payment_status) updates.payment_status = payment_status;
    if (notes) updates.notes = notes;

    // If customer phone is provided in PATCH, upsert customer and attach to order
    if (customer_phone) {
      const cleanPhone = customer_phone.replace(/\D/g, '');
      if (cleanPhone.length >= 10) {
        const { data: custRecord } = await supabaseAdmin
          .from('customers')
          .upsert(
            [
              {
                phone: cleanPhone,
                name: customer_name || 'Valued Guest',
                updated_at: new Date().toISOString(),
              },
            ],
            { onConflict: 'phone' }
          )
          .select()
          .single();
        if (custRecord?.id) {
          updates.customer_id = custRecord.id;
        }
      }
    }

    // Determine query filter: by UUID id, or by order_number
    const validUuid = toValidUuidOrNull(id);
    let query = supabaseAdmin.from('orders').update(updates);

    if (validUuid) {
      query = query.eq('id', validUuid);
    } else if (order_number) {
      query = query.eq('order_number', order_number);
    } else if (typeof id === 'string' && id.startsWith('INV-')) {
      query = query.eq('order_number', id);
    } else {
      // Fallback: check if id is in format 'ord-...' and search if any order matches
      return NextResponse.json({ error: 'Valid UUID or order_number is required to update order' }, { status: 400 });
    }

    const { data, error } = await query
      .select('*, items:order_items(*), table:cafe_tables!table_id(*), customer:customers(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // If completed or cancelled, free the table
    if ((order_status === 'completed' || order_status === 'cancelled') && data?.table_id) {
      await supabaseAdmin
        .from('cafe_tables')
        .update({ status: 'available', current_order_id: null })
        .eq('id', data.table_id);
    }

    return NextResponse.json({ order: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

