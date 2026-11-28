export interface Tenant {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  plan: 'trial' | 'starter' | 'pro' | 'enterprise';
  subscription_status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'paused';
  trial_ends_at: string;
  is_active: boolean;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  max_outlets: number;
  max_staff: number;
  contact_email?: string;
  contact_phone?: string;
  created_at: string;
  updated_at: string;
  owner?: {
    full_name: string;
    email: string;
  };
}

export interface PlatformMetrics {
  totalTenants: number;
  activeSubscriptions: number;
  trialingTenants: number;
  monthlyRecurringRevenue: number;
}
