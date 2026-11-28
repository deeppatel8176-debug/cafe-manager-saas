import { CafeSettings, Category, MenuItem, CafeTable, Customer, Order, InventoryItem, Supplier, Expense, Profile } from '@/types';

// Clean empty cafe settings template (real-time loaded from DB)
export const INITIAL_CAFE_SETTINGS: CafeSettings = {
  id: '',
  cafe_name: '',
  legal_entity_name: '',
  logo_url: '/logo.png',
  tagline: '',
  address: '',
  phone: '',
  email: '',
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

// Initial profiles (loaded dynamically from active DB session)
export const INITIAL_PROFILES: Profile[] = [];

// Clean production state - No dummy data
export const INITIAL_CATEGORIES: Category[] = [];

export const INITIAL_MENU_ITEMS: MenuItem[] = [];

export const INITIAL_TABLES: CafeTable[] = [];

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_INVENTORY: InventoryItem[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [];

export const INITIAL_EXPENSES: Expense[] = [];
