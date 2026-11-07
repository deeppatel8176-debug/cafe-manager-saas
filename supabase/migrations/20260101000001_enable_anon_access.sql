-- ==============================================================================
-- ENABLE PUBLIC & ANON ACCESS POLICIES FOR POS TERMINAL AND CASHIER
-- Run this in Supabase SQL Editor if you want the frontend to query Supabase directly
-- ==============================================================================

-- Categories
DROP POLICY IF EXISTS "Allow staff read categories" ON categories;
DROP POLICY IF EXISTS "Allow admin manage categories" ON categories;
CREATE POLICY "Allow anon read categories" ON categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage categories" ON categories FOR ALL TO anon, authenticated USING (true);

-- Menu Items & Variants
DROP POLICY IF EXISTS "Allow staff read menu_items" ON menu_items;
DROP POLICY IF EXISTS "Allow admin manage menu_items" ON menu_items;
CREATE POLICY "Allow anon read menu_items" ON menu_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage menu_items" ON menu_items FOR ALL TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff read variants" ON menu_item_variants;
DROP POLICY IF EXISTS "Allow admin manage variants" ON menu_item_variants;
CREATE POLICY "Allow anon read variants" ON menu_item_variants FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage variants" ON menu_item_variants FOR ALL TO anon, authenticated USING (true);

-- Addons
DROP POLICY IF EXISTS "Allow staff read addons" ON addons;
DROP POLICY IF EXISTS "Allow admin manage addons" ON addons;
CREATE POLICY "Allow anon read addons" ON addons FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage addons" ON addons FOR ALL TO anon, authenticated USING (true);

-- Tables
DROP POLICY IF EXISTS "Allow staff read tables" ON cafe_tables;
DROP POLICY IF EXISTS "Allow staff update table status" ON cafe_tables;
DROP POLICY IF EXISTS "Allow admin manage tables" ON cafe_tables;
CREATE POLICY "Allow anon read tables" ON cafe_tables FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage tables" ON cafe_tables FOR ALL TO anon, authenticated USING (true);

-- Orders & Items
DROP POLICY IF EXISTS "Allow staff read orders" ON orders;
DROP POLICY IF EXISTS "Allow staff insert orders" ON orders;
DROP POLICY IF EXISTS "Allow staff update orders" ON orders;
CREATE POLICY "Allow anon read orders" ON orders FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage orders" ON orders FOR ALL TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff read order_items" ON order_items;
DROP POLICY IF EXISTS "Allow staff insert order_items" ON order_items;
DROP POLICY IF EXISTS "Allow staff update order_items" ON order_items;
CREATE POLICY "Allow anon read order_items" ON order_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage order_items" ON order_items FOR ALL TO anon, authenticated USING (true);

-- Expenses
DROP POLICY IF EXISTS "Allow admin manage expenses" ON expenses;
CREATE POLICY "Allow anon read expenses" ON expenses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage expenses" ON expenses FOR ALL TO anon, authenticated USING (true);

-- Customers
DROP POLICY IF EXISTS "Allow staff read customers" ON customers;
DROP POLICY IF EXISTS "Allow staff manage customers" ON customers;
CREATE POLICY "Allow anon read customers" ON customers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage customers" ON customers FOR ALL TO anon, authenticated USING (true);

-- Inventory
DROP POLICY IF EXISTS "Allow staff read inventory" ON inventory_items;
DROP POLICY IF EXISTS "Allow admin manage inventory" ON inventory_items;
CREATE POLICY "Allow anon read inventory" ON inventory_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage inventory" ON inventory_items FOR ALL TO anon, authenticated USING (true);

-- Cafe Settings
DROP POLICY IF EXISTS "Allow authenticated read settings" ON cafe_settings;
DROP POLICY IF EXISTS "Allow admin update settings" ON cafe_settings;
CREATE POLICY "Allow anon read settings" ON cafe_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow anon manage settings" ON cafe_settings FOR ALL TO anon, authenticated USING (true);

