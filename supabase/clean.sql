-- ==============================================================================
-- CAFE MANAGEMENT & POS SYSTEM: CLEAN DATABASE SCRIPT
-- Truncates all tables while preserving schema, tables, functions, sequences & RLS
-- ==============================================================================

TRUNCATE TABLE 
    payments, 
    invoices, 
    order_item_addons, 
    order_items, 
    orders,
    menu_item_addons, 
    addons, 
    menu_item_variants, 
    menu_items, 
    categories,
    stock_movements, 
    recipe_items, 
    recipes, 
    inventory_items, 
    purchase_order_items,
    purchase_orders, 
    suppliers, 
    expenses, 
    coupons, 
    notifications, 
    audit_logs,
    cafe_tables, 
    customers 
CASCADE;

-- Reset default cafe settings to clean slate
UPDATE cafe_settings 
SET 
    cafe_name = 'My Cafe & Roastery',
    legal_entity_name = NULL,
    tagline = 'Freshly Brewed & Handcrafted',
    address = 'Shop No. 1, Main Road, City, State, PIN',
    phone = '+91 98000 00000',
    email = 'contact@mycafe.in',
    gstin = '27AABCT0000A1Z5',
    fssai_lic_no = '',
    next_invoice_number = 1001,
    next_kot_number = 101,
    invoice_footer_message = 'Thank you for visiting! Please visit us again soon.',
    updated_at = timezone('utc'::text, now())
WHERE id = 'c0000000-0000-0000-0000-000000000001';

