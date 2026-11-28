-- ==============================================================================
-- MULTI-TENANT SAAS MIGRATION
-- Adds tenant isolation, tenant signup RPC, and Super Admin capabilities
-- ==============================================================================

-- 1. Create Subscription Plan & Status Enums
DO $$ BEGIN
    CREATE TYPE subscription_plan AS ENUM ('trial', 'starter', 'pro', 'enterprise');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'paused');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. Tenants Table
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    owner_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
    plan subscription_plan NOT NULL DEFAULT 'trial',
    subscription_status subscription_status NOT NULL DEFAULT 'trialing',
    trial_ends_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '14 days'),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    stripe_customer_id VARCHAR(100),
    stripe_subscription_id VARCHAR(100),
    max_outlets INTEGER NOT NULL DEFAULT 1,
    max_staff INTEGER NOT NULL DEFAULT 5,
    contact_email VARCHAR(150),
    contact_phone VARCHAR(30),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_tenants_owner ON tenants(owner_id);
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);

-- 3. Add tenant_id to Profiles & Core Tables
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cafe_settings ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE cafe_tables ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;

-- 4. Multi-Tenant Helper Functions
CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS UUID AS $$
    SELECT tenant_id FROM profiles WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND (role = 'super_admin' OR is_platform_admin = TRUE)
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 5. Atomic Tenant & Owner Onboarding Function
CREATE OR REPLACE FUNCTION create_tenant_on_signup(
    p_user_id UUID,
    p_cafe_name VARCHAR(255),
    p_full_name VARCHAR(150),
    p_phone VARCHAR(30)
)
RETURNS JSONB AS $$
DECLARE
    new_tenant_id UUID;
    clean_slug VARCHAR(120);
    cnt INTEGER;
    final_slug VARCHAR(120);
BEGIN
    -- Generate base slug
    clean_slug := lower(regexp_replace(p_cafe_name, '[^a-zA-Z0-9]+', '-', 'g'));
    clean_slug := trim(both '-' from clean_slug);
    IF clean_slug = '' THEN
        clean_slug := 'cafe';
    END IF;

    -- Make slug unique
    final_slug := clean_slug;
    cnt := 1;
    WHILE EXISTS (SELECT 1 FROM tenants WHERE slug = final_slug) LOOP
        cnt := cnt + 1;
        final_slug := clean_slug || '-' || cnt::TEXT;
    END LOOP;

    -- 1. Create Tenant
    INSERT INTO tenants (name, slug, owner_id, contact_phone)
    VALUES (p_cafe_name, final_slug, p_user_id, p_phone)
    RETURNING id INTO new_tenant_id;

    -- 2. Upsert Owner Profile
    INSERT INTO profiles (id, full_name, email, phone, role, is_active, tenant_id)
    VALUES (
        p_user_id,
        p_full_name,
        (SELECT email FROM auth.users WHERE id = p_user_id),
        p_phone,
        'super_admin',
        TRUE,
        new_tenant_id
    )
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        role = 'super_admin',
        tenant_id = new_tenant_id,
        updated_at = timezone('utc'::text, now());

    -- 3. Create Default Cafe Settings for this Tenant
    INSERT INTO cafe_settings (tenant_id, cafe_name, phone)
    VALUES (new_tenant_id, p_cafe_name, p_phone);

    RETURN jsonb_build_object(
        'success', true,
        'tenant_id', new_tenant_id,
        'slug', final_slug
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Row Level Security Policies for Multi-Tenancy
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform admins can manage all tenants"
    ON tenants FOR ALL
    TO authenticated
    USING (is_super_admin());

CREATE POLICY "Tenants read own record"
    ON tenants FOR SELECT
    TO authenticated
    USING (id = current_tenant_id() OR owner_id = auth.uid());

CREATE POLICY "Tenant owners can update own tenant record"
    ON tenants FOR UPDATE
    TO authenticated
    USING (owner_id = auth.uid());

-- Re-scope RLS policies for tenant data isolation
DROP POLICY IF EXISTS "tenant_isolation_cafe_settings" ON cafe_settings;
CREATE POLICY "tenant_isolation_cafe_settings" ON cafe_settings
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_categories" ON categories;
CREATE POLICY "tenant_isolation_categories" ON categories
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_menu_items" ON menu_items;
CREATE POLICY "tenant_isolation_menu_items" ON menu_items
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_cafe_tables" ON cafe_tables;
CREATE POLICY "tenant_isolation_cafe_tables" ON cafe_tables
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_customers" ON customers;
CREATE POLICY "tenant_isolation_customers" ON customers
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_orders" ON orders;
CREATE POLICY "tenant_isolation_orders" ON orders
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_invoices" ON invoices;
CREATE POLICY "tenant_isolation_invoices" ON invoices
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_payments" ON payments;
CREATE POLICY "tenant_isolation_payments" ON payments
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_inventory" ON inventory_items;
CREATE POLICY "tenant_isolation_inventory" ON inventory_items
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());

DROP POLICY IF EXISTS "tenant_isolation_expenses" ON expenses;
CREATE POLICY "tenant_isolation_expenses" ON expenses
    FOR ALL TO authenticated
    USING (tenant_id = current_tenant_id() OR is_super_admin())
    WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin());
