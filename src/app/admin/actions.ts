'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { Tenant, PlatformMetrics } from '@/types/saas';

export async function getPlatformOverview(): Promise<{
  metrics: PlatformMetrics;
  tenants: Tenant[];
}> {
  const supabase = await createClient();

  const { data: tenantsData, error } = await supabase
    .from('tenants')
    .select(`
      *,
      owner:profiles!tenants_owner_id_fkey(full_name, email)
    `)
    .order('created_at', { ascending: false });

  // Fallback demo dataset if database empty or initializing
  const tenants: Tenant[] = (tenantsData && tenantsData.length > 0)
    ? (tenantsData as Tenant[])
    : [
        {
          id: 'demo-tenant-1',
          name: 'The Artisan Roastery',
          slug: 'artisan-roastery',
          owner_id: 'user-1',
          plan: 'pro',
          subscription_status: 'active',
          trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
          is_active: true,
          max_outlets: 3,
          max_staff: 15,
          contact_email: 'owner@artisanroastery.in',
          contact_phone: '+91 98765 43210',
          created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
          updated_at: new Date().toISOString(),
          owner: {
            full_name: 'Vikram Mehta',
            email: 'vikram@artisanroastery.in',
          },
        },
        {
          id: 'demo-tenant-2',
          name: 'Cafe Mocha & Bakery',
          slug: 'cafe-mocha',
          owner_id: 'user-2',
          plan: 'starter',
          subscription_status: 'trialing',
          trial_ends_at: new Date(Date.now() + 9 * 86400000).toISOString(),
          is_active: true,
          max_outlets: 1,
          max_staff: 5,
          contact_email: 'hello@cafemocha.com',
          contact_phone: '+91 98111 22334',
          created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
          updated_at: new Date().toISOString(),
          owner: {
            full_name: 'Anjali Sharma',
            email: 'anjali@cafemocha.com',
          },
        },
        {
          id: 'demo-tenant-3',
          name: 'Brew & Beans Express',
          slug: 'brew-and-beans',
          owner_id: 'user-3',
          plan: 'enterprise',
          subscription_status: 'active',
          trial_ends_at: new Date().toISOString(),
          is_active: true,
          max_outlets: 10,
          max_staff: 50,
          contact_email: 'ops@brewbeans.in',
          contact_phone: '+91 99999 88888',
          created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
          updated_at: new Date().toISOString(),
          owner: {
            full_name: 'Rajesh Patel',
            email: 'rajesh@brewbeans.in',
          },
        },
      ];

  const totalTenants = tenants.length;
  const activeSubscriptions = tenants.filter((t) => t.subscription_status === 'active').length;
  const trialingTenants = tenants.filter((t) => t.subscription_status === 'trialing').length;

  const planPricing: Record<string, number> = {
    starter: 999,
    pro: 2499,
    enterprise: 7999,
    trial: 0,
  };

  const monthlyRecurringRevenue = tenants.reduce((acc, t) => {
    if (t.subscription_status === 'active' && t.is_active) {
      return acc + (planPricing[t.plan] || 0);
    }
    return acc;
  }, 0);

  return {
    metrics: {
      totalTenants,
      activeSubscriptions,
      trialingTenants,
      monthlyRecurringRevenue,
    },
    tenants,
  };
}

export async function toggleTenantStatus(tenantId: string, currentActive: boolean) {
  const supabase = await createClient();

  await supabase
    .from('tenants')
    .update({ is_active: !currentActive, updated_at: new Date().toISOString() })
    .eq('id', tenantId);

  revalidatePath('/admin');
  revalidatePath('/admin/tenants');
  return { success: true };
}

export async function updateTenantPlan(tenantId: string, plan: Tenant['plan']) {
  const supabase = await createClient();

  await supabase
    .from('tenants')
    .update({ plan, updated_at: new Date().toISOString() })
    .eq('id', tenantId);

  revalidatePath('/admin');
  revalidatePath('/admin/tenants');
  return { success: true };
}
