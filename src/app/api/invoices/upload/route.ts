import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const orderNumber = formData.get('order_number') as string | null;

    if (!file || !orderNumber) {
      return NextResponse.json(
        { error: 'Missing file or order_number' },
        { status: 400 }
      );
    }

    const filename = `Invoice-${orderNumber}.pdf`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Supabase 'invoices' public bucket
    const { error: uploadError } = await supabaseAdmin.storage
      .from('invoices')
      .upload(filename, buffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadError) {
      console.error('Supabase storage upload error:', uploadError);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // Get public URL
    const { data } = supabaseAdmin.storage
      .from('invoices')
      .getPublicUrl(filename);

    return NextResponse.json({
      success: true,
      filename,
      publicUrl: data.publicUrl,
    });
  } catch (err: any) {
    console.error('Invoice upload handler error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}

