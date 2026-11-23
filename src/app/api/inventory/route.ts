import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('inventory_items')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ inventory: data || [] });
  } catch (err: any) {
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
    } = body;

    const { data, error } = await supabaseAdmin
      .from('inventory_items')
      .insert([
        {
          name,
          sku: sku || `SKU-${Date.now().toString(36).toUpperCase()}`,
          category: category || 'Raw Materials',
          unit: unit || 'kg',
          current_stock: Number(current_stock) || 0,
          min_stock_alert: Number(min_stock_alert) || 5,
          cost_per_unit: Number(cost_per_unit) || 0,
          supplier_name: supplier_name || null,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, current_stock, min_stock_alert, cost_per_unit } = body;

    const updates: any = { updated_at: new Date().toISOString() };
    if (current_stock !== undefined) updates.current_stock = Number(current_stock);
    if (min_stock_alert !== undefined) updates.min_stock_alert = Number(min_stock_alert);
    if (cost_per_unit !== undefined) updates.cost_per_unit = Number(cost_per_unit);

    const { data, error } = await supabaseAdmin
      .from('inventory_items')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('inventory_items').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

