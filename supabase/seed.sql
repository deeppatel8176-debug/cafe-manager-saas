-- ==============================================================================
-- CAFE MANAGEMENT & POS SYSTEM: REALISTIC INDIAN CAFE SEED DATA
-- ==============================================================================

-- 1. CAFE SETTINGS
INSERT INTO cafe_settings (
    id,
    cafe_name,
    legal_entity_name,
    tagline,
    address,
    phone,
    email,
    gstin,
    fssai_lic_no,
    currency,
    currency_code,
    tax_type,
    default_cgst_rate,
    default_sgst_rate,
    default_igst_rate,
    invoice_prefix,
    kot_prefix,
    next_invoice_number,
    next_kot_number,
    invoice_footer_message,
    thermal_printer_paper_width,
    enable_auto_inventory_deduction,
    enable_round_off
) VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'The Artisan Brew & Kitchen',
    'Artisan Hospitality Ventures LLP',
    'Specialty Coffee, Fresh Sourdough & Comfort Food',
    'Unit 4, Ground Floor, Bandra West, Mumbai, MH 400050',
    '+91 98200 12345',
    'orders@theartisanbrew.in',
    '27AABCT3518Q1ZV',
    '11521018000452',
    '₹',
    'INR',
    'GST',
    2.50,
    2.50,
    5.00,
    'ART-',
    'KOT-',
    1001,
    101,
    'Thank you for brewing memories with us! Follow @artisanbrew on IG.',
    80,
    true,
    true
) ON CONFLICT (id) DO NOTHING;

-- 2. CATEGORIES
INSERT INTO categories (id, name, slug, description, display_order, is_active) VALUES
('b1000000-0000-0000-0000-000000000001', 'Hot Specialty Coffees', 'hot-coffees', 'Handcrafted espresso-based brews made with 100% Arabica beans', 1, true),
('b1000000-0000-0000-0000-000000000002', 'Iced Brews & Cold Coffee', 'iced-brews', 'Chilled espresso beverages, frappes, and 18-hr cold brews', 2, true),
('b1000000-0000-0000-0000-000000000003', 'Artisan Sourdough & Sandwiches', 'sandwiches', 'Grilled paninis and sourdough melts with house condiments', 3, true),
('b1000000-0000-0000-0000-000000000004', 'Wood-Fired Pizza & Pizzettas', 'pizzas', 'Thin-crust artisan pizzas with fresh bocconcini', 4, true),
('b1000000-0000-0000-0000-000000000005', 'Pastries & Desserts', 'desserts', 'Freshly baked croissants, brownies, and New York cheesecakes', 5, true),
('b1000000-0000-0000-0000-000000000006', 'Teas & Coolers', 'teas-coolers', 'Kashmiri Kahwa, organic green teas, and sparkling lemonades', 6, true)
ON CONFLICT (id) DO NOTHING;

-- 3. MENU ITEMS & VARIANTS

-- 3.1 Hot Coffees
INSERT INTO menu_items (id, category_id, name, description, sku, base_price, is_veg, is_beverage, prep_time_minutes, gst_rate, is_available, is_featured) VALUES
('m1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'Cappuccino Supreme', 'Double ristretto espresso with silky microfoam and cocoa dust', 'COF-CAP-01', 220.00, true, true, 5, 5.00, true, true),
('m1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', 'Cafe Latte', 'Espresso poured with velvety steamed whole milk', 'COF-LAT-02', 230.00, true, true, 5, 5.00, true, false),
('m1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000001', 'Spanish Cortado', 'Equal parts rich espresso and textured warm condensed milk', 'COF-COR-03', 190.00, true, true, 4, 5.00, true, false),
('m1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000001', 'Hazelnut Mocha', 'Espresso, dark Belgian chocolate ganache, hazelnut syrup, and milk', 'COF-MOC-04', 270.00, true, true, 6, 5.00, true, true)
ON CONFLICT (id) DO NOTHING;

-- Variants for Cappuccino
INSERT INTO menu_item_variants (id, menu_item_id, name, price, sku, is_default) VALUES
('v1000000-0000-0000-0000-000000000001', 'm1000000-0000-0000-0000-000000000001', 'Regular (240ml)', 220.00, 'COF-CAP-REG', true),
('v1000000-0000-0000-0000-000000000002', 'm1000000-0000-0000-0000-000000000001', 'Large (360ml)', 260.00, 'COF-CAP-LRG', false)
ON CONFLICT (id) DO NOTHING;

-- Variants for Latte
INSERT INTO menu_item_variants (id, menu_item_id, name, price, sku, is_default) VALUES
('v1000000-0000-0000-0000-000000000003', 'm1000000-0000-0000-0000-000000000002', 'Regular (250ml)', 230.00, 'COF-LAT-REG', true),
('v1000000-0000-0000-0000-000000000004', 'm1000000-0000-0000-0000-000000000002', 'Grande (400ml)', 280.00, 'COF-LAT-GRN', false)
ON CONFLICT (id) DO NOTHING;

-- 3.2 Iced Brews
INSERT INTO menu_items (id, category_id, name, description, sku, base_price, is_veg, is_beverage, prep_time_minutes, gst_rate, is_available, is_featured) VALUES
('m1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000002', 'Classic Cold Coffee Frappe', 'Blended rich coffee, French vanilla cream, and chocolate swirls', 'ICD-FRP-05', 250.00, true, true, 5, 5.00, true, true),
('m1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000002', '18-Hour Nitro Cold Brew', 'Steeped overnight single-origin Chikmagalur beans, smooth and low acid', 'ICD-CLD-06', 240.00, true, true, 3, 5.00, true, false)
ON CONFLICT (id) DO NOTHING;

-- 3.3 Sandwiches & Pizzas
INSERT INTO menu_items (id, category_id, name, description, sku, base_price, is_veg, is_beverage, prep_time_minutes, gst_rate, is_available, is_featured) VALUES
('m1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000003', 'Pesto Sun-Dried Tomato Panini', 'Fresh bocconcini, basil walnut pesto, and sun-dried tomatoes on sourdough', 'SND-PST-07', 320.00, true, false, 12, 5.00, true, true),
('m1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000003', 'Smoked BBQ Chicken Sourdough', 'Tender shredded chicken, aged cheddar, caramelised onions, and tangy BBQ', 'SND-CHK-08', 360.00, false, false, 12, 5.00, true, true),
('m1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000004', 'Margherita Bocconcini Pizza (10")', 'San Marzano tomato base, fresh basil leaves, and melt-in-mouth mozzarella', 'PIZ-MAR-09', 440.00, true, false, 15, 5.00, true, true),
('m1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000005', 'Warm Belgian Chocolate Brownie', 'Fudgy dark chocolate walnut brownie with sea salt crust', 'DES-BRN-10', 180.00, true, false, 3, 5.00, true, false)
ON CONFLICT (id) DO NOTHING;

-- 4. ADDONS
INSERT INTO addons (id, name, price, is_veg, is_available) VALUES
('a1000000-0000-0000-0000-000000000001', 'Extra Espresso Shot', 50.00, true, true),
('a1000000-0000-0000-0000-000000000002', 'Oat Milk Swap', 60.00, true, true),
('a1000000-0000-0000-0000-000000000003', 'Almond Milk Swap', 60.00, true, true),
('a1000000-0000-0000-0000-000000000004', 'Caramel Drizzle / Vanilla Syrup', 40.00, true, true),
('a1000000-0000-0000-0000-000000000005', 'Extra Mozzarella Cheese', 70.00, true, true),
('a1000000-0000-0000-0000-000000000006', 'Jalapeño & Olives', 40.00, true, true),
('a1000000-0000-0000-0000-000000000007', 'Vanilla Gelato Scoop', 80.00, true, true)
ON CONFLICT (id) DO NOTHING;

-- Link Addons to Menu Items
INSERT INTO menu_item_addons (menu_item_id, addon_id) VALUES
('m1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001'),
('m1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002'),
('m1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000003'),
('m1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000004'),
('m1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001'),
('m1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002'),
('m1000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000005'),
('m1000000-0000-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000006'),
('m1000000-0000-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000005'),
('m1000000-0000-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000005'),
('m1000000-0000-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000007')
ON CONFLICT DO NOTHING;

-- 5. CAFE TABLES
INSERT INTO cafe_tables (id, table_number, section_name, capacity, status, sort_order) VALUES
('t1000000-0000-0000-0000-000000000001', 'T-01', 'Indoor AC Hall', 2, 'available', 1),
('t1000000-0000-0000-0000-000000000002', 'T-02', 'Indoor AC Hall', 4, 'occupied', 2),
('t1000000-0000-0000-0000-000000000003', 'T-03', 'Indoor AC Hall', 4, 'available', 3),
('t1000000-0000-0000-0000-000000000004', 'T-04', 'Indoor AC Hall', 6, 'reserved', 4),
('t1000000-0000-0000-0000-000000000005', 'T-05', 'Courtyard Garden', 2, 'available', 5),
('t1000000-0000-0000-0000-000000000006', 'T-06', 'Courtyard Garden', 4, 'cleaning', 6),
('t1000000-0000-0000-0000-000000000007', 'T-07', 'Courtyard Garden', 4, 'available', 7),
('t1000000-0000-0000-0000-000000000008', 'T-08', 'Mezzanine Lounge', 6, 'available', 8)
ON CONFLICT (id) DO NOTHING;

-- 6. SAMPLE CUSTOMERS
INSERT INTO customers (id, phone, name, email, loyalty_points, total_spent, total_orders) VALUES
('c1000000-0000-0000-0000-000000000001', '+91 98199 88776', 'Aarav Mehta', 'aarav.mehta@example.com', 185.00, 3700.00, 12),
('c1000000-0000-0000-0000-000000000002', '+91 97654 32109', 'Rhea Sharma', 'rhea.s@example.com', 75.00, 1500.00, 5),
('c1000000-0000-0000-0000-000000000003', '+91 99887 76655', 'Vikramaditya Roy', 'vikram.roy@example.com', 320.00, 6400.00, 18)
ON CONFLICT (id) DO NOTHING;

-- 7. COUPONS
INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, is_active) VALUES
('cp100000-0000-0000-0000-000000000001', 'WELCOME10', '10% Flat Discount for First Time Guests', 'percentage', 10.00, 300.00, 100.00, true),
('cp100000-0000-0000-0000-000000000002', 'BREWLOVER', '₹50 Flat OFF on all coffee orders over ₹350', 'flat', 50.00, 350.00, 50.00, true)
ON CONFLICT (id) DO NOTHING;

-- 8. INVENTORY ITEMS (Raw Ingredients)
INSERT INTO inventory_items (id, name, sku, category, unit, current_stock, min_stock_alert, cost_per_unit, supplier_name) VALUES
('i1000000-0000-0000-0000-000000000001', 'Arabica Coffee Beans (Estate Grade)', 'RAW-COF-01', 'Beverage Raw', 'kg', 18.500, 5.000, 1200.00, 'Blue Mountain Estate Plantation'),
('i1000000-0000-0000-0000-000000000002', 'Fresh Cow Milk (Full Cream)', 'RAW-MLK-02', 'Dairy', 'L', 34.000, 10.000, 64.00, 'Country Pure Dairy Farms'),
('i1000000-0000-0000-0000-000000000003', 'Oat Milk Barista Edition', 'RAW-OAT-03', 'Dairy Alternatives', 'L', 12.000, 4.000, 240.00, 'Urban Platter Provisions'),
('i1000000-0000-0000-0000-000000000004', 'Mozzarella Bocconcini Cheese', 'RAW-CHS-04', 'Dairy', 'kg', 8.200, 3.000, 680.00, 'Flanders Dairy Ltd'),
('i1000000-0000-0000-0000-000000000005', 'Artisan Sourdough Loaf', 'RAW-SDR-05', 'Bakery', 'pcs', 15.000, 5.000, 110.00, 'The Crust Bakehouse'),
('i1000000-0000-0000-0000-000000000006', 'Paper Coffee Cups & Lids 8oz', 'RAW-CUP-06', 'Packaging', 'pcs', 350.000, 100.000, 4.50, 'EcoPack Solutions India'),
('i1000000-0000-0000-0000-000000000007', 'San Marzano Tomato Pizza Sauce', 'RAW-SCE-07', 'Produce', 'kg', 2.100, 5.000, 220.00, 'Olive Tree Gourmet') -- Low stock example
ON CONFLICT (id) DO NOTHING;

-- 9. SUPPLIERS
INSERT INTO suppliers (id, name, contact_person, phone, email, gstin, address, payment_terms) VALUES
('s1000000-0000-0000-0000-000000000001', 'Blue Mountain Estate Plantation', 'Ramesh Rao', '+91 94481 22334', 'sales@bluemountain.in', '29AAACB1234F1Z8', 'Chikmagalur, Karnataka', 'Net 15'),
('s1000000-0000-0000-0000-000000000002', 'Country Pure Dairy Farms', 'Sunil Patil', '+91 98220 55443', 'orders@countrypure.com', '27AABCP9876R1Z2', 'Pune, Maharashtra', 'Weekly Cash'),
('s1000000-0000-0000-0000-000000000003', 'EcoPack Solutions India', 'Pooja Agarwal', '+91 98110 33445', 'info@ecopack.in', '27AAECE4433K1Z4', 'Navi Mumbai, Maharashtra', 'Net 30')
ON CONFLICT (id) DO NOTHING;

-- 10. EXPENSES (Sample initial expenses)
INSERT INTO expenses (id, expense_date, category, title, amount, payment_method, paid_to, notes) VALUES
('e1000000-0000-0000-0000-000000000001', CURRENT_DATE - INTERVAL '1 day', 'electricity', 'Adani Electricity Monthly Bill', 14500.00, 'upi', 'Adani Electricity Ltd', 'Monthly cafe operations bill'),
('e1000000-0000-0000-0000-000000000002', CURRENT_DATE - INTERVAL '2 days', 'maintenance', 'Espresso Machine De-scaling & Service', 2800.00, 'cash', 'La Marzocco Tech', 'Filter mesh and gasket replacements'),
('e1000000-0000-0000-0000-000000000003', CURRENT_DATE, 'ingredients', 'Daily Fresh Vegetables & Herbs', 1250.00, 'cash', 'Bandra Fresh Market', 'Basil leaves, rocket, cherry tomatoes')
ON CONFLICT (id) DO NOTHING;

