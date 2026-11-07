-- ==============================================================================
-- CAFE MANAGEMENT & POS SYSTEM: PETPOOJA-INSPIRED COMPLETE SCHEMA MIGRATION
-- Database: PostgreSQL (Supabase Compatible)
-- Version: 1.0.0
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CUSTOM ENUMS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('super_admin', 'manager', 'cashier', 'kitchen_staff');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway', 'delivery');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('unpaid', 'partially_paid', 'paid', 'refunded');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'card', 'split', 'online');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE table_status AS ENUM ('available', 'occupied', 'reserved', 'cleaning');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE stock_movement_type AS ENUM ('purchase', 'order_consumption', 'waste', 'manual_adjustment', 'return');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE expense_category AS ENUM ('rent', 'electricity', 'salary', 'maintenance', 'ingredients', 'transportation', 'marketing', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. CORE & CONFIGURATION TABLES

-- 3.1 CAFE SETTINGS
CREATE TABLE IF NOT EXISTS cafe_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_name VARCHAR(255) NOT NULL DEFAULT 'The Artisan Roastery & Cafe',
    legal_entity_name VARCHAR(255),
    tagline VARCHAR(255) DEFAULT 'Finest Brews & Artisan Bites',
    logo_url TEXT,
    address TEXT NOT NULL DEFAULT 'Shop 14, High Street Avenue, Mumbai, Maharashtra 400050',
    phone VARCHAR(30) NOT NULL DEFAULT '+91 98765 43210',
    email VARCHAR(100) DEFAULT 'hello@theartisancafe.in',
    gstin VARCHAR(20) DEFAULT '27AABCT3518Q1ZV',
    fssai_lic_no VARCHAR(50) DEFAULT '11521018000452',
    currency VARCHAR(10) NOT NULL DEFAULT '₹',
    currency_code VARCHAR(10) NOT NULL DEFAULT 'INR',
    tax_type VARCHAR(20) NOT NULL DEFAULT 'GST', -- GST or FLAT
    default_cgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 2.50, -- 2.5% CGST
    default_sgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 2.50, -- 2.5% SGST
    default_igst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    invoice_prefix VARCHAR(10) NOT NULL DEFAULT 'INV-',
    kot_prefix VARCHAR(10) NOT NULL DEFAULT 'KOT-',
    next_invoice_number INTEGER NOT NULL DEFAULT 1001,
    next_kot_number INTEGER NOT NULL DEFAULT 101,
    invoice_footer_message TEXT DEFAULT 'Thank you for visiting! Please visit us again soon.',
    thermal_printer_paper_width INTEGER DEFAULT 80, -- 80mm or 58mm
    enable_auto_inventory_deduction BOOLEAN DEFAULT TRUE,
    enable_round_off BOOLEAN DEFAULT TRUE,
    business_hours JSONB DEFAULT '{"monday": {"open": "08:00", "close": "23:00"}, "tuesday": {"open": "08:00", "close": "23:00"}, "wednesday": {"open": "08:00", "close": "23:00"}, "thursday": {"open": "08:00", "close": "23:00"}, "friday": {"open": "08:00", "close": "23:00"}, "saturday": {"open": "08:00", "close": "23:30"}, "sunday": {"open": "08:00", "close": "23:30"}}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3.2 PROFILES (Staff & Admin)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(30),
    role user_role NOT NULL DEFAULT 'cashier',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    pin_code VARCHAR(10), -- Fast 4-digit POS switch PIN
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. MENU TABLES

-- 4.1 CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.2 MENU ITEMS
CREATE TABLE IF NOT EXISTS menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    sku VARCHAR(50) UNIQUE,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    is_veg BOOLEAN NOT NULL DEFAULT TRUE,
    is_beverage BOOLEAN NOT NULL DEFAULT FALSE,
    prep_time_minutes INTEGER DEFAULT 10,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    image_url TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.3 MENU ITEM VARIANTS (Sizes, Portions)
CREATE TABLE IF NOT EXISTS menu_item_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- e.g. Regular, Large, Double Shot
    price NUMERIC(10, 2) NOT NULL,
    sku VARCHAR(50),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.4 ADDONS
CREATE TABLE IF NOT EXISTS addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL, -- Extra Shot, Oat Milk, Cheddar Slice
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    is_veg BOOLEAN NOT NULL DEFAULT TRUE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.5 MENU ITEM ADDONS JUNCTION
CREATE TABLE IF NOT EXISTS menu_item_addons (
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES addons(id) ON DELETE CASCADE,
    PRIMARY KEY (menu_item_id, addon_id)
);

-- 5. TABLES & SEATING
CREATE TABLE IF NOT EXISTS cafe_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number VARCHAR(20) NOT NULL UNIQUE,
    section_name VARCHAR(50) NOT NULL DEFAULT 'Main Dining', -- Indoor, Outdoor, Balcony, Mezzanine
    capacity INTEGER NOT NULL DEFAULT 4,
    status table_status NOT NULL DEFAULT 'available',
    current_order_id UUID,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. CUSTOMERS & LOYALTY
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(120),
    address TEXT,
    dob DATE,
    notes TEXT,
    loyalty_points NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_spent NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_orders INTEGER NOT NULL DEFAULT 0,
    last_order_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. DISCOUNTS & COUPONS
CREATE TABLE IF NOT EXISTS coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage', -- 'percentage' or 'flat'
    discount_value NUMERIC(10, 2) NOT NULL,
    min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    max_discount_amount NUMERIC(10, 2),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. ORDERS & ORDER ITEMS

-- 8.1 ORDERS
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) NOT NULL UNIQUE,
    kot_number VARCHAR(50),
    order_type order_type NOT NULL DEFAULT 'dine_in',
    table_id UUID REFERENCES cafe_tables(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    order_status order_status NOT NULL DEFAULT 'pending',
    payment_status payment_status NOT NULL DEFAULT 'unpaid',
    
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount_reason VARCHAR(150),
    coupon_id UUID REFERENCES coupons(id) ON DELETE SET NULL,
    
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    round_off NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    
    notes TEXT,
    cancellation_reason TEXT,
    cancelled_by UUID REFERENCES profiles(id),
    cancelled_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Link table's current_order_id foreign key back to orders
ALTER TABLE cafe_tables 
    ADD CONSTRAINT fk_cafe_tables_current_order 
    FOREIGN KEY (current_order_id) REFERENCES orders(id) ON DELETE SET NULL;

-- 8.2 ORDER ITEMS
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE RESTRICT,
    variant_id UUID REFERENCES menu_item_variants(id) ON DELETE SET NULL,
    item_name VARCHAR(150) NOT NULL,
    variant_name VARCHAR(100),
    unit_price NUMERIC(10, 2) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    subtotal NUMERIC(10, 2) NOT NULL,
    special_instructions TEXT,
    item_status order_status NOT NULL DEFAULT 'preparing',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8.3 ORDER ITEM ADDONS
CREATE TABLE IF NOT EXISTS order_item_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES addons(id) ON DELETE RESTRICT,
    addon_name VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1
);

-- 9. BILLING, INVOICES & PAYMENTS

-- 9.1 INVOICES
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    subtotal NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 2.50,
    cgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    sgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 2.50,
    sgst_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    round_off NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL,
    pdf_url TEXT,
    whatsapp_status VARCHAR(50) DEFAULT 'not_sent', -- 'sent', 'delivered', 'failed', 'not_sent'
    whatsapp_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9.2 PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    payment_method payment_method NOT NULL DEFAULT 'cash',
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    transaction_ref VARCHAR(100),
    cashier_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'completed', -- completed, pending, refunded, failed
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. INVENTORY & RECIPES

-- 10.1 INVENTORY ITEMS
CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) UNIQUE,
    category VARCHAR(80) NOT NULL DEFAULT 'Beverage Raw', -- Dairy, Bakery, Produce, Packaging
    unit VARCHAR(30) NOT NULL, -- 'kg', 'g', 'L', 'ml', 'pcs'
    current_stock NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    min_stock_alert NUMERIC(12, 3) NOT NULL DEFAULT 5.000,
    cost_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    supplier_name VARCHAR(150),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10.2 RECIPES (BOM - Bill of Materials)
CREATE TABLE IF NOT EXISTS recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    variant_id UUID REFERENCES menu_item_variants(id) ON DELETE CASCADE,
    recipe_name VARCHAR(150) NOT NULL,
    instructions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_recipe_item_variant UNIQUE (menu_item_id, variant_id)
);

-- 10.3 RECIPE ITEMS
CREATE TABLE IF NOT EXISTS recipe_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity_required NUMERIC(10, 3) NOT NULL CHECK (quantity_required > 0),
    unit VARCHAR(30) NOT NULL
);

-- 10.4 STOCK MOVEMENTS
CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    movement_type stock_movement_type NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL, -- positive for restock, negative for deduction
    unit_cost NUMERIC(10, 2),
    reference_id UUID, -- order_id, purchase_order_id, etc.
    notes TEXT,
    performed_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. SUPPLIERS & PURCHASES

-- 11.1 SUPPLIERS
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(100),
    gstin VARCHAR(30),
    address TEXT,
    payment_terms VARCHAR(100) DEFAULT 'Net 15',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11.2 PURCHASE ORDERS
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_number VARCHAR(50) NOT NULL UNIQUE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    supplier_invoice_no VARCHAR(100),
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(30) NOT NULL DEFAULT 'unpaid',
    status VARCHAR(30) NOT NULL DEFAULT 'received', -- pending, received, cancelled
    notes TEXT,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11.3 PURCHASE ORDER ITEMS
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity NUMERIC(12, 3) NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. EXPENSES
CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    category expense_category NOT NULL DEFAULT 'other',
    title VARCHAR(150) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_method payment_method NOT NULL DEFAULT 'cash',
    paid_to VARCHAR(150),
    notes TEXT,
    receipt_url TEXT,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. NOTIFICATIONS & AUDIT LOGS

-- 13.1 NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'info', -- 'kot_new', 'order_ready', 'low_stock', 'payment'
    link TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13.2 AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id),
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id UUID,
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. STORED PROCEDURES & ATOMIC FUNCTIONS

-- Function to safely generate unique sequential invoice numbers
CREATE OR REPLACE FUNCTION get_next_invoice_number()
RETURNS VARCHAR(50) AS $$
DECLARE
    prefix_val VARCHAR(10);
    next_val INTEGER;
    formatted_no VARCHAR(50);
BEGIN
    SELECT invoice_prefix, next_invoice_number INTO prefix_val, next_val
    FROM cafe_settings
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        prefix_val := 'INV-';
        next_val := 1001;
    END IF;

    formatted_no := prefix_val || TO_CHAR(CURRENT_DATE, 'YYMM') || '-' || LPAD(next_val::TEXT, 5, '0');

    UPDATE cafe_settings
    SET next_invoice_number = next_val + 1,
        updated_at = timezone('utc'::text, now());

    RETURN formatted_no;
END;
$$ LANGUAGE plpgsql;

-- Function to generate sequential KOT numbers
CREATE OR REPLACE FUNCTION get_next_kot_number()
RETURNS VARCHAR(50) AS $$
DECLARE
    prefix_val VARCHAR(10);
    next_val INTEGER;
    formatted_no VARCHAR(50);
BEGIN
    SELECT kot_prefix, next_kot_number INTO prefix_val, next_val
    FROM cafe_settings
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        prefix_val := 'KOT-';
        next_val := 101;
    END IF;

    formatted_no := prefix_val || LPAD(next_val::TEXT, 4, '0');

    UPDATE cafe_settings
    SET next_kot_number = next_val + 1,
        updated_at = timezone('utc'::text, now());

    RETURN formatted_no;
END;
$$ LANGUAGE plpgsql;

-- 15. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_item_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_item_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_item_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin/manager
CREATE OR REPLACE FUNCTION is_manager_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'manager') AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Authenticated users can read active profiles; admins can modify
CREATE POLICY "Allow authenticated read profiles" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow users update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Allow admin manage all profiles" ON profiles FOR ALL TO authenticated USING (is_manager_or_admin());

-- Cafe Settings: Authenticated read; Manager/Admin write
CREATE POLICY "Allow authenticated read settings" ON cafe_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin update settings" ON cafe_settings FOR ALL TO authenticated USING (is_manager_or_admin());

-- Menu, Categories, Tables: All authenticated staff can read; Manager/Admin can write
CREATE POLICY "Allow staff read categories" ON categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage categories" ON categories FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow staff read menu_items" ON menu_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage menu_items" ON menu_items FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow staff read variants" ON menu_item_variants FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage variants" ON menu_item_variants FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow staff read addons" ON addons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage addons" ON addons FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow staff read item_addons" ON menu_item_addons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage item_addons" ON menu_item_addons FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow staff read tables" ON cafe_tables FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff update table status" ON cafe_tables FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow admin manage tables" ON cafe_tables FOR ALL TO authenticated USING (is_manager_or_admin());

-- Orders & Order Items: All authenticated staff can create & read
CREATE POLICY "Allow staff read orders" ON orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff insert orders" ON orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow staff update orders" ON orders FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow staff read order_items" ON order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff insert order_items" ON order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow staff update order_items" ON order_items FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow staff read order_item_addons" ON order_item_addons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff insert order_item_addons" ON order_item_addons FOR INSERT TO authenticated WITH CHECK (true);

-- Customers, Invoices & Payments:
CREATE POLICY "Allow staff read customers" ON customers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff manage customers" ON customers FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow staff read invoices" ON invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff insert invoices" ON invoices FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow staff read payments" ON payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff insert payments" ON payments FOR INSERT TO authenticated WITH CHECK (true);

-- Notifications & Audit
CREATE POLICY "Allow staff read notifications" ON notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow staff update notifications" ON notifications FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow staff read audit_logs" ON audit_logs FOR SELECT TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow staff insert audit_logs" ON audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- Inventory & Suppliers: Manager/Admin full; Cashiers can read stock
CREATE POLICY "Allow staff read inventory" ON inventory_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage inventory" ON inventory_items FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow staff manage stock movements" ON stock_movements FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow staff read recipes" ON recipes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage recipes" ON recipes FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow staff read recipe_items" ON recipe_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage recipe_items" ON recipe_items FOR ALL TO authenticated USING (is_manager_or_admin());

CREATE POLICY "Allow admin manage suppliers" ON suppliers FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow admin manage purchase_orders" ON purchase_orders FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow admin manage purchase_order_items" ON purchase_order_items FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow admin manage expenses" ON expenses FOR ALL TO authenticated USING (is_manager_or_admin());
CREATE POLICY "Allow staff read coupons" ON coupons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin manage coupons" ON coupons FOR ALL TO authenticated USING (is_manager_or_admin());

