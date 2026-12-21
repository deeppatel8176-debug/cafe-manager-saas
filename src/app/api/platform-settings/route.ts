import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

const DEFAULT_SUPPORT_CONTACT = {
  support_email: '4techsupport.222@gmail.com',
  support_phone: '+91 9824908176',
  support_hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST (24/7 SLA for Enterprise).',
  company_name: '4Tech',
  office_address: 'Office No. 222',
  maps_url: 'https://maps.app.goo.gl/uDPRntp5sjTWPwnVA',
};

export async function GET() {
  try {
    const res = await query(
      `SELECT key, value FROM platform_settings WHERE key IN ('free_trial_enabled', 'support_contact')`
    );

    let freeTrialEnabled = true;
    let supportContact = DEFAULT_SUPPORT_CONTACT;

    for (const row of res.rows || []) {
      if (row.key === 'free_trial_enabled' && row.value !== undefined) {
        freeTrialEnabled = Boolean(row.value);
      }
      if (row.key === 'support_contact' && row.value && typeof row.value === 'object') {
        supportContact = {
          support_email: row.value.support_email || DEFAULT_SUPPORT_CONTACT.support_email,
          support_phone: row.value.support_phone || DEFAULT_SUPPORT_CONTACT.support_phone,
          support_hours: row.value.support_hours || DEFAULT_SUPPORT_CONTACT.support_hours,
          company_name: row.value.company_name || DEFAULT_SUPPORT_CONTACT.company_name,
          office_address: row.value.office_address || DEFAULT_SUPPORT_CONTACT.office_address,
          maps_url: row.value.maps_url || DEFAULT_SUPPORT_CONTACT.maps_url,
        };
      }
    }

    return NextResponse.json({ freeTrialEnabled, supportContact });
  } catch (err) {
    console.error('GET /api/platform-settings error:', err);
    return NextResponse.json({
      freeTrialEnabled: true,
      supportContact: DEFAULT_SUPPORT_CONTACT,
    });
  }
}
