import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');

    if (phone) {
      const clean = phone.replace(/\D/g, '');
      const { data, error } = await supabaseAdmin
        .from('customers')
        .select('*')
        .ilike('phone', `%${clean}%`)
        .limit(10);

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ customers: data || [] });
    }

    const { data, error } = await supabaseAdmin
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ customers: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, name, email, address, dob, loyalty_points } = body;

    if (!phone || !name) {
      return NextResponse.json({ error: 'Phone and Name are required' }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, '');

    const { data, error } = await supabaseAdmin
      .from('customers')
      .upsert(
        [
          {
            phone: cleanPhone,
            name: name.trim(),
            email: email ? email.trim() : null,
            address: address ? address.trim() : null,
            dob: dob || null,
            loyalty_points: typeof loyalty_points === 'number' ? loyalty_points : 0,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'phone' }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ customer: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('customers').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

