'use server';

import { revalidatePath } from 'next/cache';
import { query } from '@/lib/db';
import { Tenant, PlatformMetrics, SaaSPlan } from '@/types/saas';

// ─── 1. PLATFORM OVERVIEW (DYNAMIC POSTGRES QUERY) ──────────────────────────
export async function getPlatformOverview(): Promise<{
  metrics: PlatformMetrics;
  tenants: Tenant[];
}> {
  try {
    const res = await query(`
      SELECT 
        t.id,
        t.name,
        t.slug,
        t.owner_id,
        COALESCE(t.plan, 'trial') as plan,
        COALESCE(t.subscription_status, 'trialing') as subscription_status,
        t.trial_ends_at,
        COALESCE(t.is_active, true) as is_active,
        t.contact_email,
        t.contact_phone,
        t.max_outlets,
        t.max_staff,
        t.created_at,
        t.updated_at,
        p.full_name as owner_name,
        p.email as owner_email,
        (SELECT COUNT(*)::int FROM orders o WHERE o.tenant_id = t.id) as total_orders,
        (SELECT COALESCE(SUM(o.total_amount), 0)::numeric FROM orders o WHERE o.tenant_id = t.id AND o.payment_status = 'paid') as total_revenue,
        (SELECT COUNT(*)::int FROM cafe_tables tab WHERE tab.tenant_id = t.id) as total_tables
      FROM tenants t
      LEFT JOIN profiles p ON t.owner_id = p.id
      ORDER BY t.created_at DESC
    `);

    const tenants: Tenant[] = (res.rows || []).map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      owner_id: row.owner_id,
      plan: row.plan || 'trial',
      subscription_status: row.subscription_status || 'trialing',
      trial_ends_at: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : new Date().toISOString(),
      is_active: Boolean(row.is_active),
      contact_email: row.contact_email || row.owner_email || '',
      contact_phone: row.contact_phone || '',
      max_outlets: Number(row.max_outlets) || 1,
      max_staff: Number(row.max_staff) || 5,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      owner: {
        full_name: row.owner_name || 'Cafe Owner',
        email: row.owner_email || row.contact_email || '',
      },
      total_orders: Number(row.total_orders) || 0,
      total_revenue: Number(row.total_revenue) || 0,
      total_tables: Number(row.total_tables) || 0,
    }));

    // Fetch plan rates dynamically from saas_pricing_plans
    const plansRes = await query(`SELECT id, monthly_price FROM saas_pricing_plans`).catch(() => ({ rows: [] }));
    const planPriceMap: Record<string, number> = {
      starter: 999,
      pro: 1999,
      enterprise: 3999,
      trial: 0,
    };
    for (const p of plansRes.rows || []) {
      planPriceMap[p.id] = Number(p.monthly_price) || 0;
    }

    const totalTenants = tenants.length;
    const activeSubscriptions = tenants.filter((t) => t.is_active && t.plan !== 'trial').length;
    const trialingTenants = tenants.filter((t) => t.plan === 'trial' || t.subscription_status === 'trialing').length;

    const monthlyRecurringRevenue = tenants.reduce((acc, t) => {
      if (t.is_active && t.plan !== 'trial') {
        return acc + (planPriceMap[t.plan] || 0);
      }
      return acc;
    }, 0);

    const totalSystemRevenue = tenants.reduce((sum, t) => sum + (t.total_revenue || 0), 0);
    const totalOrdersPlaced = tenants.reduce((sum, t) => sum + (t.total_orders || 0), 0);

    return {
      metrics: {
        totalTenants,
        activeSubscriptions,
        trialingTenants,
        monthlyRecurringRevenue,
        totalSystemRevenue,
        totalOrdersPlaced,
      },
      tenants,
    };
  } catch (err) {
    console.error('getPlatformOverview error:', err);
    // Return empty safe fallbacks so page never crashes
    return {
      metrics: {
        totalTenants: 0,
        activeSubscriptions: 0,
        trialingTenants: 0,
        monthlyRecurringRevenue: 0,
        totalSystemRevenue: 0,
        totalOrdersPlaced: 0,
      },
      tenants: [],
    };
  }
}

// ─── 2. TOGGLE TENANT STATUS ────────────────────────────────────────────────
export async function toggleTenantStatus(tenantId: string, currentActive: boolean) {
  try {
    await query(
      `UPDATE tenants SET is_active = $1, updated_at = NOW() WHERE id = $2`,
      [!currentActive, tenantId]
    );
    revalidatePath('/admin');
    revalidatePath('/admin/tenants');
    return { success: true };
  } catch (err) {
    console.error('toggleTenantStatus error:', err);
    return { error: 'Failed to update tenant status' };
  }
}

// ─── 3. UPDATE TENANT PLAN ──────────────────────────────────────────────────
export async function updateTenantPlan(tenantId: string, plan: Tenant['plan']) {
  try {
    const newStatus = plan === 'trial' ? 'trialing' : 'active';
    const planMetaRes = await query(
      `SELECT COALESCE(max_outlets, 1) as max_outlets, COALESCE(max_staff, 5) as max_staff FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [plan]
    ).catch(() => ({ rows: [] as any[] }));
    const fallbackOutlets = plan === 'enterprise' ? 4 : 1;
    const maxOutlets = Number(planMetaRes.rows[0]?.max_outlets) || fallbackOutlets;
    const maxStaff = Number(planMetaRes.rows[0]?.max_staff) || (plan === 'enterprise' ? 999 : plan === 'pro' ? 5 : 1);

    await query(
      `UPDATE tenants 
       SET plan = $1::subscription_plan, subscription_status = $2, max_outlets = $3, max_staff = $4, updated_at = NOW() 
       WHERE id = $5 OR parent_tenant_id = $5`,
      [plan, newStatus, maxOutlets, maxStaff, tenantId]
    );
    revalidatePath('/admin');
    revalidatePath('/admin/tenants');
    return { success: true };
  } catch (err) {
    console.error('updateTenantPlan error:', err);
    return { error: 'Failed to update tenant plan' };
  }
}

// ─── 4. EXTEND TRIAL ────────────────────────────────────────────────────────
export async function extendTenantTrial(tenantId: string, days: number = 14) {
  try {
    await query(
      `UPDATE tenants 
       SET trial_ends_at = GREATEST(COALESCE(trial_ends_at, NOW()), NOW()) + ($1 || ' days')::INTERVAL, 
           subscription_status = 'active',
           is_active = true,
           updated_at = NOW() 
       WHERE id = $2`,
      [days, tenantId]
    );
    revalidatePath('/admin');
    revalidatePath('/admin/tenants');
    return { success: true };
  } catch (err) {
    console.error('extendTenantTrial error:', err);
    return { error: 'Failed to extend trial' };
  }
}

// ─── 5. DELETE TENANT (ADMIN ACTION) ────────────────────────────────────────
export async function deleteTenantAction(tenantId: string) {
  try {
    // Delete cafe related tables in order
    await query(`DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE tenant_id = $1)`, [tenantId]).catch(() => {});
    await query(`DELETE FROM orders WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM cafe_tables WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM menu_items WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM categories WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM cafe_settings WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM profiles WHERE tenant_id = $1`, [tenantId]).catch(() => {});
    await query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);

    revalidatePath('/admin');
    revalidatePath('/admin/tenants');
    return { success: true };
  } catch (err) {
    console.error('deleteTenantAction error:', err);
    return { error: 'Failed to delete tenant' };
  }
}

// ─── 6. GET PRICING PLANS (DYNAMIC) ─────────────────────────────────────────
export async function getPricingPlans(): Promise<SaaSPlan[]> {
  try {
    const res = await query(`
      SELECT 
        p.*,
        (SELECT COUNT(*)::int FROM tenants t WHERE t.plan::text = p.id AND t.is_active = true) as subscriber_count
      FROM saas_pricing_plans p
      ORDER BY p.monthly_price ASC
    `);

    return (res.rows || []).map((row) => ({
      id: row.id,
      name: row.name,
      badge: row.badge || '',
      description: row.description || '',
      monthly_price: Number(row.monthly_price) || 0,
      yearly_price: Number(row.yearly_price) || 0,
      max_tables: Number(row.max_tables) || 0,
      max_staff: Number(row.max_staff) || 0,
      max_outlets: Number(row.max_outlets) || 1,
      features: Array.isArray(row.features) ? row.features : [],
      is_popular: Boolean(row.is_popular),
      is_active: Boolean(row.is_active),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      subscriber_count: Number(row.subscriber_count) || 0,
    }));
  } catch (err) {
    console.error('getPricingPlans error:', err);
    return [];
  }
}

// ─── 7. UPDATE PRICING PLAN ─────────────────────────────────────────────────
export async function updatePricingPlan(
  planId: string,
  data: {
    name: string;
    badge: string;
    description: string;
    monthly_price: number;
    yearly_price: number;
    max_outlets?: number;
    max_tables?: number;
    is_popular: boolean;
    is_active: boolean;
    features?: string[];
  }
) {
  try {
    await query(
      `UPDATE saas_pricing_plans
       SET 
         name = $1,
         badge = $2,
         description = $3,
         monthly_price = $4,
         yearly_price = $5,
         is_popular = $6,
         is_active = $7,
         features = COALESCE($8::jsonb, features),
         max_outlets = COALESCE($9, max_outlets),
         max_tables = COALESCE($10, max_tables),
         updated_at = NOW()
       WHERE id = $11`,
      [
        data.name,
        data.badge,
        data.description,
        data.monthly_price,
        data.yearly_price,
        data.is_popular,
        data.is_active,
        data.features ? JSON.stringify(data.features) : null,
        data.max_outlets ?? null,
        data.max_tables ?? null,
        planId,
      ]
    );

    revalidatePath('/admin/pricing');
    revalidatePath('/admin');
    revalidatePath('/');
    return { success: true };
  } catch (err) {
    console.error('updatePricingPlan error:', err);
    return { error: 'Failed to update plan' };
  }
}

// ─── 8. PLATFORM SETTINGS (14-DAY FREE TRIAL TOGGLE) ─────────────────────────
export async function getFreeTrialSetting(): Promise<boolean> {
  try {
    const res = await query(
      `SELECT value FROM platform_settings WHERE key = 'free_trial_enabled' LIMIT 1`
    );
    const val = res.rows[0]?.value;
    return val === undefined ? true : Boolean(val);
  } catch {
    return true;
  }
}

export async function toggleFreeTrialSetting(enabled: boolean) {
  try {
    await query(
      `INSERT INTO platform_settings (key, value, updated_at)
       VALUES ('free_trial_enabled', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()`,
      [JSON.stringify(enabled)]
    );
    revalidatePath('/admin/pricing');
    revalidatePath('/admin');
    revalidatePath('/');
    revalidatePath('/register');
    return { success: true, freeTrialEnabled: enabled };
  } catch (err) {
    console.error('toggleFreeTrialSetting error:', err);
    return { error: 'Failed to update trial setting' };
  }
}

// ─── 9. BILLING & REVENUE OVERVIEW ──────────────────────────────────────────
export interface SubscriptionPaymentRecord {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  contact_email: string;
  plan_id: string;
  billing_cycle: string;
  amount: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  status: string;
  created_at: string;
  paid_at: string | null;
}

export interface PlanRevenueBreakdown {
  planId: string;
  planName: string;
  monthlyPrice: number;
  activeCount: number;
  mrrContribution: number;
}

export async function getBillingAndRevenue(): Promise<{
  summary: {
    totalCollected: number;
    thisMonthCollected: number;
    mrr: number;
    arr: number;
    paidCount: number;
    pendingCount: number;
    failedCount: number;
  };
  planBreakdown: PlanRevenueBreakdown[];
  payments: SubscriptionPaymentRecord[];
}> {
  try {
    const [paymentsRes, tenantsRes, plansRes] = await Promise.all([
      query(`
        SELECT 
          sp.id,
          sp.tenant_id,
          COALESCE(t.name, 'Unknown Cafe') as tenant_name,
          COALESCE(t.slug, '') as tenant_slug,
          COALESCE(t.contact_email, '') as contact_email,
          sp.plan_id,
          COALESCE(sp.billing_cycle, 'monthly') as billing_cycle,
          COALESCE(sp.amount, 0)::numeric as amount,
          COALESCE(sp.currency, 'INR') as currency,
          COALESCE(sp.razorpay_order_id, '') as razorpay_order_id,
          sp.razorpay_payment_id,
          COALESCE(sp.status, 'created') as status,
          sp.created_at,
          sp.paid_at
        FROM subscription_payments sp
        LEFT JOIN tenants t ON t.id = sp.tenant_id
        ORDER BY COALESCE(sp.paid_at, sp.created_at) DESC
        LIMIT 200
      `).catch(() => ({ rows: [] as any[] })),
      query(`
        SELECT plan::text as plan, subscription_status, is_active
        FROM tenants
      `).catch(() => ({ rows: [] as any[] })),
      query(`
        SELECT id, name, monthly_price::numeric as monthly_price
        FROM saas_pricing_plans
        ORDER BY monthly_price ASC
      `).catch(() => ({ rows: [] as any[] })),
    ]);

    const payments: SubscriptionPaymentRecord[] = (paymentsRes.rows || []).map((r) => ({
      id: r.id,
      tenant_id: r.tenant_id,
      tenant_name: r.tenant_name,
      tenant_slug: r.tenant_slug,
      contact_email: r.contact_email,
      plan_id: r.plan_id || 'starter',
      billing_cycle: r.billing_cycle || 'monthly',
      amount: Number(r.amount) || 0,
      currency: r.currency || 'INR',
      razorpay_order_id: r.razorpay_order_id || '',
      razorpay_payment_id: r.razorpay_payment_id || null,
      status: r.status || 'created',
      created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      paid_at: r.paid_at ? new Date(r.paid_at).toISOString() : null,
    }));

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let totalCollected = 0;
    let thisMonthCollected = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let failedCount = 0;

    for (const p of payments) {
      if (p.status === 'paid') {
        paidCount++;
        totalCollected += p.amount;
        const ts = new Date(p.paid_at || p.created_at).getTime();
        if (ts >= monthStart) {
          thisMonthCollected += p.amount;
        }
      } else if (p.status === 'failed') {
        failedCount++;
      } else {
        pendingCount++;
      }
    }

    const planPriceMap: Record<string, { name: string; price: number }> = {
      starter: { name: 'Starter', price: 999 },
      pro: { name: 'Pro', price: 1999 },
      enterprise: { name: 'Enterprise', price: 3999 },
    };
    for (const pl of plansRes.rows || []) {
      planPriceMap[pl.id] = {
        name: pl.name || pl.id,
        price: Number(pl.monthly_price) || 0,
      };
    }

    const activeCounts: Record<string, number> = {};
    let mrr = 0;
    for (const t of tenantsRes.rows || []) {
      if (t.is_active && t.plan && t.plan !== 'trial' && t.subscription_status !== 'paused' && t.subscription_status !== 'canceled') {
        activeCounts[t.plan] = (activeCounts[t.plan] || 0) + 1;
        mrr += planPriceMap[t.plan]?.price || 0;
      }
    }

    const planBreakdown: PlanRevenueBreakdown[] = Object.entries(planPriceMap).map(([planId, info]) => {
      const count = activeCounts[planId] || 0;
      return {
        planId,
        planName: info.name,
        monthlyPrice: info.price,
        activeCount: count,
        mrrContribution: count * info.price,
      };
    });

    return {
      summary: {
        totalCollected,
        thisMonthCollected,
        mrr,
        arr: mrr * 12,
        paidCount,
        pendingCount,
        failedCount,
      },
      planBreakdown,
      payments,
    };
  } catch (err) {
    console.error('getBillingAndRevenue error:', err);
    return {
      summary: {
        totalCollected: 0,
        thisMonthCollected: 0,
        mrr: 0,
        arr: 0,
        paidCount: 0,
        pendingCount: 0,
        failedCount: 0,
      },
      planBreakdown: [],
      payments: [],
    };
  }
}

// ─── 10. PLATFORM ANNOUNCEMENTS / NOTIFICATIONS ─────────────────────────────
export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'feature' | 'warning' | 'offer';
  target_audience: 'all' | 'active' | 'trial' | 'starter' | 'pro' | 'enterprise';
  is_active: boolean;
  created_at: string;
  expires_at: string | null;
}

async function ensureAnnouncementsTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS platform_announcements (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      target_audience TEXT NOT NULL DEFAULT 'all',
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ
    )
  `);
}

export async function getAnnouncements(): Promise<PlatformAnnouncement[]> {
  try {
    await ensureAnnouncementsTable();
    const res = await query(`
      SELECT id, title, message, type, target_audience, is_active, created_at, expires_at
      FROM platform_announcements
      ORDER BY created_at DESC
    `);
    return (res.rows || []).map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      type: (r.type || 'info') as PlatformAnnouncement['type'],
      target_audience: (r.target_audience || 'all') as PlatformAnnouncement['target_audience'],
      is_active: Boolean(r.is_active),
      created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      expires_at: r.expires_at ? new Date(r.expires_at).toISOString() : null,
    }));
  } catch (err) {
    console.error('getAnnouncements error:', err);
    return [];
  }
}

export async function createAnnouncement(data: {
  title: string;
  message: string;
  type: string;
  target_audience: string;
  expires_at?: string | null;
}) {
  try {
    await ensureAnnouncementsTable();
    await query(
      `INSERT INTO platform_announcements (title, message, type, target_audience, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        data.title.trim(),
        data.message.trim(),
        data.type || 'info',
        data.target_audience || 'all',
        data.expires_at ? new Date(data.expires_at).toISOString() : null,
      ]
    );
    revalidatePath('/admin/notifications');
    return { success: true };
  } catch (err) {
    console.error('createAnnouncement error:', err);
    return { error: 'Failed to send announcement' };
  }
}

export async function toggleAnnouncementStatus(id: string, currentActive: boolean) {
  try {
    await ensureAnnouncementsTable();
    await query(`UPDATE platform_announcements SET is_active = $1 WHERE id = $2`, [!currentActive, id]);
    revalidatePath('/admin/notifications');
    return { success: true };
  } catch (err) {
    console.error('toggleAnnouncementStatus error:', err);
    return { error: 'Failed to update announcement' };
  }
}

export async function deleteAnnouncement(id: string) {
  try {
    await ensureAnnouncementsTable();
    await query(`DELETE FROM platform_announcements WHERE id = $1`, [id]);
    revalidatePath('/admin/notifications');
    return { success: true };
  } catch (err) {
    console.error('deleteAnnouncement error:', err);
    return { error: 'Failed to delete announcement' };
  }
}

// ─── 11. PLATFORM SUPPORT / CONTACT SETTINGS & INQUIRIES ────────────────────
export interface PlatformContactInfo {
  support_email: string;
  support_phone: string;
  support_hours: string;
  company_name: string;
  office_address: string;
}

const DEFAULT_CONTACT_INFO: PlatformContactInfo = {
  support_email: 'support@cafemanager.io',
  support_phone: '+91 98765 43210',
  support_hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST (24/7 SLA for Enterprise).',
  company_name: 'CafeSync Hospitality Technologies',
  office_address: 'SG Highway, Bodakdev, Ahmedabad, Gujarat 380054, India',
};

export async function getPlatformContactInfo(): Promise<PlatformContactInfo> {
  try {
    const res = await query(
      `SELECT value FROM platform_settings WHERE key = 'support_contact' LIMIT 1`
    );
    const val = res.rows[0]?.value;
    if (val && typeof val === 'object') {
      return {
        support_email: val.support_email || DEFAULT_CONTACT_INFO.support_email,
        support_phone: val.support_phone || DEFAULT_CONTACT_INFO.support_phone,
        support_hours: val.support_hours || DEFAULT_CONTACT_INFO.support_hours,
        company_name: val.company_name || DEFAULT_CONTACT_INFO.company_name,
        office_address: val.office_address || DEFAULT_CONTACT_INFO.office_address,
      };
    }
    return DEFAULT_CONTACT_INFO;
  } catch {
    return DEFAULT_CONTACT_INFO;
  }
}

export async function updatePlatformContactInfo(data: PlatformContactInfo) {
  try {
    const payload: PlatformContactInfo = {
      support_email: (data.support_email || '').trim() || DEFAULT_CONTACT_INFO.support_email,
      support_phone: (data.support_phone || '').trim() || DEFAULT_CONTACT_INFO.support_phone,
      support_hours: (data.support_hours || '').trim() || DEFAULT_CONTACT_INFO.support_hours,
      company_name: (data.company_name || '').trim() || DEFAULT_CONTACT_INFO.company_name,
      office_address: (data.office_address || '').trim() || DEFAULT_CONTACT_INFO.office_address,
    };

    await query(
      `INSERT INTO platform_settings (key, value, updated_at)
       VALUES ('support_contact', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()`,
      [JSON.stringify(payload)]
    );

    revalidatePath('/');
    revalidatePath('/admin/settings');
    return { success: true, contact: payload };
  } catch (err) {
    console.error('updatePlatformContactInfo error:', err);
    return { error: 'Failed to save contact settings' };
  }
}

export interface SupportInquiryRecord {
  id: string;
  name: string;
  cafe_name: string | null;
  contact: string;
  message: string;
  created_at: string;
}

export async function getSupportInquiries(): Promise<SupportInquiryRecord[]> {
  try {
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
    const res = await query(`
      SELECT id, name, cafe_name, contact, message, created_at
      FROM support_inquiries
      ORDER BY created_at DESC
      LIMIT 50
    `);
    return (res.rows || []).map((r) => ({
      id: r.id,
      name: r.name,
      cafe_name: r.cafe_name || null,
      contact: r.contact,
      message: r.message,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    }));
  } catch (err) {
    console.error('getSupportInquiries error:', err);
    return [];
  }
}

export async function deleteSupportInquiry(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await query(`DELETE FROM support_inquiries WHERE id = $1`, [id]);
    revalidatePath('/admin');
    revalidatePath('/admin/settings');
    return { success: true };
  } catch (err) {
    console.error('deleteSupportInquiry error:', err);
    return { success: false, error: 'Failed to delete inquiry.' };
  }
}
