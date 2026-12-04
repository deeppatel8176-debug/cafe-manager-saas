import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const cafeName = String(body.cafeName || '').trim();
    const contact = String(body.contact || '').trim();
    const message = String(body.message || '').trim();

    if (!name || !contact || !message) {
      return NextResponse.json(
        { error: 'Please fill in your name, email/phone, and message.' },
        { status: 400 }
      );
    }

    await query(`
      CREATE TABLE IF NOT EXISTS support_inquiries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        cafe_name TEXT,
        contact TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await query(
      `INSERT INTO support_inquiries (name, cafe_name, contact, message)
       VALUES ($1, $2, $3, $4)`,
      [name, cafeName || null, contact, message]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('POST /api/support error:', err);
    return NextResponse.json(
      { error: 'Unable to submit right now. Please email support@cafemanager.io.' },
      { status: 500 }
    );
  }
}
