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
  parent_tenant_id?: string | null;
  contact_email?: string;
  contact_phone?: string;
  created_at: string;
  updated_at: string;
  owner?: {
    full_name: string;
    email: string;
  };
  total_orders?: number;
  total_revenue?: number;
  total_tables?: number;
}

export interface PlatformMetrics {
  totalTenants: number;
  activeSubscriptions: number;
  trialingTenants: number;
  monthlyRecurringRevenue: number;
  totalSystemRevenue?: number;
  totalOrdersPlaced?: number;
}

export interface SaaSPlan {
  id: string;
  name: string;
  badge: string;
  description: string;
  monthly_price: number;
  yearly_price: number;
  max_tables: number;
  max_staff: number;
  max_outlets?: number;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  updated_at?: string;
  subscriber_count?: number;
}
