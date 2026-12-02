import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await query(
      `SELECT value FROM platform_settings WHERE key = 'free_trial_enabled' LIMIT 1`
    );
    const val = res.rows[0]?.value;
    const freeTrialEnabled = val === undefined ? true : Boolean(val);
    return NextResponse.json({ freeTrialEnabled });
  } catch (err) {
    console.error('GET /api/platform-settings error:', err);
    return NextResponse.json({ freeTrialEnabled: true });
  }
}
