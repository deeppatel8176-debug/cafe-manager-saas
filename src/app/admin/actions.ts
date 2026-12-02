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
       SET trial_ends_at = GREATEST(trial_ends_at, NOW()) + ($1 || ' days')::INTERVAL, 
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
         updated_at = NOW()
       WHERE id = $10`,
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
