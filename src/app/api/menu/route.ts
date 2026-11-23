import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

function toValidUuidOrNull(val: any) {
  if (!val || typeof val !== 'string') return null;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(val) ? val : null;
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('menu_items')
      .select('*, variants:menu_item_variants(*), category:categories(*)')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ menuItems: data || [], menu_items: data || [] });
  } catch (err: any) {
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
    } = body;

    if (!name) {
      return NextResponse.json({ error: 'Item name is required' }, { status: 400 });
    }

    // 1. Resolve valid category_id UUID
    let validCatId = toValidUuidOrNull(category_id);
    if (!validCatId) {
      // Look up first existing category in Supabase
      const { data: firstCat } = await supabaseAdmin
        .from('categories')
        .select('id')
        .limit(1)
        .maybeSingle();

      if (firstCat?.id) {
        validCatId = firstCat.id;
      } else {
        // Create a default category in Supabase
        const { data: newCat } = await supabaseAdmin
          .from('categories')
          .insert([
            {
              name: 'General Menu',
              slug: `general-${Date.now()}`,
              description: 'Standard cafe menu items',
              display_order: 1,
            },
          ])
          .select('id')
          .single();
        if (newCat?.id) validCatId = newCat.id;
      }
    }

    if (!validCatId) {
      return NextResponse.json({ error: 'Could not resolve a valid category for menu item' }, { status: 400 });
    }

    // 2. Ensure unique SKU
    const uniqueSku = sku ? `${sku}-${Date.now().toString().slice(-4)}` : `SKU-${Date.now().toString().slice(-6)}`;

    // 3. Insert menu item
    const { data, error } = await supabaseAdmin
      .from('menu_items')
      .insert([
        {
          name: name.trim(),
          category_id: validCatId,
          base_price: Number(base_price) || 0,
          sku: uniqueSku,
          description: description || null,
          is_veg: is_veg !== undefined ? is_veg : true,
          is_beverage: is_beverage !== undefined ? is_beverage : false,
          prep_time_minutes: Number(prep_time_minutes) || 10,
          gst_rate: Number(gst_rate) || 5,
          is_available: is_available !== undefined ? is_available : true,
        },
      ])
      .select('*, category:categories(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ menuItem: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, is_available, base_price, name, description, category_id, sku, is_veg, is_beverage, prep_time_minutes } = body;

    const validId = toValidUuidOrNull(id);
    if (!validId) {
      return NextResponse.json({ error: 'Valid UUID required for update' }, { status: 400 });
    }

    const updates: any = { updated_at: new Date().toISOString() };
    if (is_available !== undefined) updates.is_available = is_available;
    if (base_price !== undefined) updates.base_price = Number(base_price);
    if (name) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (category_id) updates.category_id = category_id;
    if (sku) updates.sku = sku;
    if (is_veg !== undefined) updates.is_veg = is_veg;
    if (is_beverage !== undefined) updates.is_beverage = is_beverage;
    if (prep_time_minutes !== undefined) updates.prep_time_minutes = Number(prep_time_minutes);

    const { data, error } = await supabaseAdmin
      .from('menu_items')
      .update(updates)
      .eq('id', validId)
      .select('*, category:categories(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ menuItem: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const validId = toValidUuidOrNull(id);
    if (!validId) return NextResponse.json({ error: 'Valid UUID required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('menu_items').delete().eq('id', validId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
