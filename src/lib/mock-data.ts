import { CafeSettings, Category, MenuItem, CafeTable, Customer, Order, InventoryItem, Supplier, Expense, Profile } from '@/types';

// Clean default cafe settings template for Indian GST cafe
export const INITIAL_CAFE_SETTINGS: CafeSettings = {
  id: 'c0000000-0000-0000-0000-000000000001',
  cafe_name: 'Pie Cafe',
  legal_entity_name: 'Pie Cafe',
  logo_url: '/logo.png',
  tagline: 'Freshly Brewed & Handcrafted',
  address: 'Shop No. 1, Main Road, City, State, PIN',
  phone: '+91 98000 00000',
  email: 'contact@mycafe.in',
  gstin: '',
  fssai_lic_no: '',
  currency: '₹',
  currency_code: 'INR',
  tax_type: 'GST',
  default_cgst_rate: 2.5,
  default_sgst_rate: 2.5,
  default_igst_rate: 5.0,
  invoice_prefix: 'INV-',
  kot_prefix: 'KOT-',
  next_invoice_number: 1001,
  next_kot_number: 101,
  invoice_footer_message: 'Thank you for visiting! Please visit us again soon.',
  thermal_printer_paper_width: 80,
  enable_dual_kot_printer: true,
  cashier_printer_name: 'Cashier Thermal Printer',
  cashier_printer_paper_width: 80,
  print_counter_copy: true,
  kitchen_printer_name: 'Kitchen KOT Printer',
  kitchen_printer_paper_width: 80,
  print_kitchen_copy: true,
  auto_print_kot: false,
  enable_auto_inventory_deduction: true,
  enable_round_off: true,
  business_hours: {
    monday: { open: '08:00', close: '23:00' },
    tuesday: { open: '08:00', close: '23:00' },
    wednesday: { open: '08:00', close: '23:00' },
    thursday: { open: '08:00', close: '23:00' },
    friday: { open: '08:00', close: '23:30' },
    saturday: { open: '08:00', close: '23:30' },
    sunday: { open: '08:00', close: '23:30' },
  },
};

// Initial admin staff profile so the system can be operated immediately
export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'u0000000-0000-0000-0000-000000000001',
    full_name: 'Store Administrator',
    email: 'admin@mycafe.in',
    phone: '+91 98000 00000',
    role: 'super_admin',
    is_active: true,
    pin_code: '1234',
  },
  {
    id: 'u0000000-0000-0000-0000-000000000002',
    full_name: 'Store Manager',
    email: 'manager@mycafe.in',
    phone: '+91 98000 00001',
    role: 'manager',
    is_active: true,
    pin_code: '2345',
  },
  {
    id: 'u0000000-0000-0000-0000-000000000003',
    full_name: 'Cashier Staff',
    email: 'cashier@mycafe.in',
    phone: '+91 98000 00002',
    role: 'cashier',
    is_active: true,
    pin_code: '3456',
  },
  {
    id: 'u0000000-0000-0000-0000-000000000004',
    full_name: 'Kitchen Staff',
    email: 'kitchen@mycafe.in',
    phone: '+91 98000 00003',
    role: 'kitchen_staff',
    is_active: true,
    pin_code: '4567',
  },
];

// Clean empty production state - No dummy data
export const INITIAL_CATEGORIES: Category[] = [];

export const INITIAL_MENU_ITEMS: MenuItem[] = [];

export const INITIAL_TABLES: CafeTable[] = [];

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_INVENTORY: InventoryItem[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [];

export const INITIAL_EXPENSES: Expense[] = [];
