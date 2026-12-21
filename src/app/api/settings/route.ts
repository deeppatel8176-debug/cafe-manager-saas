import { NextResponse } from 'next/server';
import { resolveTenantId } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = await resolveTenantId(searchParams.get('tenant_id'));

    if (!tenantId) {
      return NextResponse.json({ settings: null });
    }

    const [res, tenantRes] = await Promise.all([
      query(`SELECT * FROM cafe_settings WHERE tenant_id = $1 LIMIT 1`, [tenantId]),
      query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]),
    ]);

    const rawSettings = res.rows[0] || null;
    const normalizedSettings = rawSettings
      ? {
          ...rawSettings,
          default_cgst_rate: Number(rawSettings.default_cgst_rate ?? 2.5),
          default_sgst_rate: Number(rawSettings.default_sgst_rate ?? 2.5),
          thermal_printer_paper_width: Number(rawSettings.thermal_printer_paper_width ?? 80),
        }
      : null;

    return NextResponse.json({
      settings: normalizedSettings,
      plan: tenantRes.rows[0]?.plan || 'starter',
    });
  } catch (err: any) {
    console.error('GET /api/settings error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const tenantId = await resolveTenantId(body.tenant_id);

    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant found' }, { status: 400 });
    }

    // Check if settings exists for tenant & resolve plan
    const [existing, tenantPlanRes] = await Promise.all([
      query(`SELECT id FROM cafe_settings WHERE tenant_id = $1 LIMIT 1`, [tenantId]),
      query(`SELECT plan FROM tenants WHERE id = $1 LIMIT 1`, [tenantId]),
    ]);
    const tenantPlan = String(tenantPlanRes.rows[0]?.plan || 'starter').toLowerCase();
    const canCustomLogo = tenantPlan === 'pro' || tenantPlan === 'enterprise';

    const logoVal = !canCustomLogo || body.logo_url === undefined ? undefined : (body.logo_url || '');
    if (typeof logoVal === 'string' && logoVal.length > 0) {
      const isAllowedLogo =
        logoVal.startsWith('/') ||
        logoVal.startsWith('https://') ||
        logoVal.startsWith('data:image/png;base64,') ||
        logoVal.startsWith('data:image/jpeg;base64,') ||
        logoVal.startsWith('data:image/webp;base64,');
      if (!isAllowedLogo || logoVal.length > 600_000) {
        return NextResponse.json({ error: 'Invalid or oversized logo image' }, { status: 400 });
      }
    }

    let res;
    const cgstRate =
      body.default_cgst_rate !== undefined && body.default_cgst_rate !== null
        ? Number(body.default_cgst_rate)
        : null;
    const sgstRate =
      body.default_sgst_rate !== undefined && body.default_sgst_rate !== null
        ? Number(body.default_sgst_rate)
        : null;
    const igstRate =
      body.default_igst_rate !== undefined && body.default_igst_rate !== null
        ? Number(body.default_igst_rate)
        : null;
    const enableRoundOff =
      typeof body.enable_round_off === 'boolean' ? body.enable_round_off : null;

    if (existing.rows.length > 0) {
      res = await query(
        `
        UPDATE cafe_settings
        SET 
          cafe_name = COALESCE($1, cafe_name),
          legal_entity_name = COALESCE($2, legal_entity_name),
          tagline = COALESCE($3, tagline),
          address = COALESCE($4, address),
          phone = COALESCE($5, phone),
          email = COALESCE($6, email),
          gstin = COALESCE($7, gstin),
          fssai_lic_no = COALESCE($8, fssai_lic_no),
          logo_url = CASE WHEN $9::text IS NOT NULL THEN NULLIF($9, '') ELSE logo_url END,
          default_cgst_rate = COALESCE($10, default_cgst_rate),
          default_sgst_rate = COALESCE($11, default_sgst_rate),
          default_igst_rate = COALESCE($12, default_igst_rate),
          invoice_prefix = COALESCE($13, invoice_prefix),
          kot_prefix = COALESCE($14, kot_prefix),
          thermal_printer_paper_width = COALESCE($15, thermal_printer_paper_width),
          enable_round_off = COALESCE($16, enable_round_off),
          tax_type = COALESCE($17, tax_type),
          updated_at = now()
        WHERE tenant_id = $18
        RETURNING *;
      `,
        [
          body.cafe_name,
          body.legal_entity_name,
          body.tagline,
          body.address,
          body.phone,
          body.email,
          body.gstin,
          body.fssai_lic_no,
          logoVal ?? null,
          cgstRate,
          sgstRate,
          igstRate,
          body.invoice_prefix ?? null,
          body.kot_prefix ?? null,
          body.thermal_printer_paper_width ?? null,
          enableRoundOff,
          body.tax_type ?? null,
          tenantId,
        ]
      );
    } else {
      res = await query(
        `
        INSERT INTO cafe_settings (
          tenant_id,
          cafe_name,
          legal_entity_name,
          tagline,
          address,
          phone,
          email,
          gstin,
          fssai_lic_no,
          logo_url,
          default_cgst_rate,
          default_sgst_rate,
          default_igst_rate,
          invoice_prefix,
          kot_prefix,
          thermal_printer_paper_width,
          enable_round_off,
          tax_type
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *;
      `,
        [
          tenantId,
          body.cafe_name || 'My Cafe',
          body.legal_entity_name,
          body.tagline,
          body.address || '',
          body.phone || '',
          body.email || '',
          body.gstin || '',
          body.fssai_lic_no || '',
          body.logo_url || null,
          cgstRate ?? 2.5,
          sgstRate ?? 2.5,
          igstRate ?? 5.0,
          body.invoice_prefix || 'INV-',
          body.kot_prefix || 'KOT-',
          body.thermal_printer_paper_width || '80mm',
          enableRoundOff ?? true,
          body.tax_type || 'GST',
        ]
      );
    }

    const row = res.rows[0];
    const normalizedSettings = row
      ? {
          ...row,
          default_cgst_rate:
            row.default_cgst_rate !== null && row.default_cgst_rate !== undefined
              ? Number(row.default_cgst_rate)
              : 2.5,
          default_sgst_rate:
            row.default_sgst_rate !== null && row.default_sgst_rate !== undefined
              ? Number(row.default_sgst_rate)
              : 2.5,
          default_igst_rate:
            row.default_igst_rate !== null && row.default_igst_rate !== undefined
              ? Number(row.default_igst_rate)
              : 5,
        }
      : row;

    return NextResponse.json({ settings: normalizedSettings });
  } catch (err: any) {
    console.error('PATCH /api/settings error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
