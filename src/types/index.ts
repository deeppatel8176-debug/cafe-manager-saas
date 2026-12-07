// ==============================================================================
// CAFE MANAGEMENT & POS SOFTWARE - TYPESCRIPT DATA CONTRACTS
// ==============================================================================

export type UserRole = 'super_admin' | 'manager' | 'cashier' | 'kitchen_staff' | 'waiter';

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled';

export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid' | 'refunded';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'split' | 'online';

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';

export type ExpenseCategory = 'rent' | 'electricity' | 'salary' | 'maintenance' | 'ingredients' | 'transportation' | 'marketing' | 'other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  is_active: boolean;
  pin_code?: string;
  avatar_url?: string;
  has_password?: boolean;
}

export interface LoyaltySettings {
  loyalty_enabled: boolean;
  points_per_100: number;        // points earned per ₹100 spent (default 10)
  redemption_value: number;      // 1 point = ₹X (default 0.1 -> 10 points = ₹1)
  min_redemption_points: number; // minimum points to redeem (default 1000)
  max_redemption_pct: number;    // max % of bill redeemable (default 50)
  points_expiry_days: number;    // 0 = no expiry (default 365)
  welcome_bonus_points: number;  // points on first visit (default 20)
}

export interface CafeSettings {
  id: string;
  cafe_name: string;
  legal_entity_name?: string;
  tagline?: string;
  logo_url?: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  fssai_lic_no: string;
  currency: string;
  currency_code: string;
  tax_type: 'GST' | 'FLAT';
  default_cgst_rate: number;
  default_sgst_rate: number;
  default_igst_rate: number;
  invoice_prefix: string;
  kot_prefix: string;
  next_invoice_number: number;
  next_kot_number: number;
  invoice_footer_message: string;
  thermal_printer_paper_width: number;
  // Dual KOT & Printer Station Config
  enable_dual_kot_printer?: boolean;
  cashier_printer_name?: string;
  cashier_printer_paper_width?: number; // 80 or 58
  print_counter_copy?: boolean;
  kitchen_printer_name?: string;
  kitchen_printer_paper_width?: number; // 80 or 58
  print_kitchen_copy?: boolean;
  auto_print_kot?: boolean;
  enable_auto_inventory_deduction: boolean;
  enable_round_off: boolean;
  business_hours?: Record<string, { open: string; close: string }>;
  // Loyalty Program (Pro plan only)
  loyalty_enabled?: boolean;
  loyalty_points_per_100?: number;
  loyalty_redemption_value?: number;
  loyalty_min_redemption?: number;
  loyalty_max_redemption_pct?: number;
  loyalty_expiry_days?: number;
  loyalty_welcome_bonus?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  display_order: number;
  is_active: boolean;
  is_beverage?: boolean; // true = ☕ Bar/Cashier station, false = 🥪 Kitchen station
}

export interface MenuItemVariant {
  id: string;
  menu_item_id: string;
  name: string;
  price: number;
  sku?: string;
  is_default: boolean;
  is_available: boolean;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
  is_veg: boolean;
  is_available: boolean;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description?: string;
  sku?: string;
  base_price: number;
  is_veg: boolean;
  is_beverage: boolean;
  prep_time_minutes: number;
  gst_rate: number;
  image_url?: string;
  is_available: boolean;
  is_featured: boolean;
  category?: Category;
  variants?: MenuItemVariant[];
  addons?: Addon[];
}

export interface CafeTable {
  id: string;
  table_number: string;
  section_name: string;
  capacity: number;
  status: TableStatus;
  current_order_id?: string;
  sort_order: number;
  active_order?: Order;
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  email?: string;
  address?: string;
  dob?: string;
  loyalty_points: number;
  total_spent: number;
  total_orders: number;
  last_order_at?: string;
}

export interface OrderItemAddon {
  id?: string;
  addon_id: string;
  addon_name: string;
  price: number;
  quantity: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  variant_id?: string;
  item_name: string;
  variant_name?: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  special_instructions?: string;
  item_status: OrderStatus;
  addons?: OrderItemAddon[];
}

export interface Order {
  id: string;
  order_number: string;
  kot_number?: string;
  order_type: OrderType;
  table_id?: string;
  table?: CafeTable;
  customer_id?: string;
  customer?: Customer;
  staff_id?: string;
  staff?: Profile;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: number;
  discount_amount: number;
  discount_reason?: string;
  coupon_id?: string;
  tax_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  round_off: number;
  total_amount: number;
  notes?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  order_id: string;
  order?: Order;
  invoice_number: string;
  invoice_date: string;
  subtotal: number;
  discount_amount: number;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  round_off: number;
  total_amount: number;
  pdf_url?: string;
  whatsapp_status: 'sent' | 'delivered' | 'failed' | 'not_sent';
  whatsapp_sent_at?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  invoice_id?: string;
  payment_method: PaymentMethod;
  amount: number;
  transaction_ref?: string;
  cashier_id?: string;
  status: 'completed' | 'pending' | 'refunded' | 'failed';
  notes?: string;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku?: string;
  category: string;
  unit: string;
  current_stock: number;
  min_stock_alert: number;
  cost_per_unit: number;
  supplier_name?: string;
  is_active: boolean;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact_person?: string;
  phone: string;
  email?: string;
  gstin?: string;
  address?: string;
  payment_terms?: string;
  is_active: boolean;
}

export interface Expense {
  id: string;
  expense_date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  payment_method: PaymentMethod;
  paid_to?: string;
  notes?: string;
  receipt_url?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'kot_new' | 'order_ready' | 'low_stock' | 'payment';
  link?: string;
  is_read: boolean;
  created_at: string;
}

