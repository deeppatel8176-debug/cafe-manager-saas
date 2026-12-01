import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        id,
        name,
        badge,
        description,
        monthly_price::numeric as monthly_price,
        yearly_price::numeric as yearly_price,
        max_tables,
        max_staff,
        COALESCE(max_outlets, 1) as max_outlets,
        features,
        is_popular,
        is_active
      FROM saas_pricing_plans 
      WHERE is_active = true 
      ORDER BY monthly_price ASC
    `);

    const plans = (res.rows || []).map((row) => ({
      ...row,
      monthly_price: Number(row.monthly_price) || 0,
      yearly_price: Number(row.yearly_price) || 0,
      max_outlets: Number(row.max_outlets) || 1,
      features: Array.isArray(row.features) ? row.features : [],
    }));

    return NextResponse.json({ plans });
  } catch (err) {
    console.error('GET /api/pricing error:', err);
    return NextResponse.json({ plans: [] }, { status: 500 });
  }
}
