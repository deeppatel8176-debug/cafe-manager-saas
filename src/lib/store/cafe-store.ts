import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CafeSettings,
  Category,
  MenuItem,
  CafeTable,
  Customer,
  Order,
  OrderItem,
  InventoryItem,
  Supplier,
  Expense,
  NotificationItem,
  OrderStatus,
  PaymentStatus,
  TableStatus,
} from '@/types';
import {
  INITIAL_CAFE_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_INVENTORY,
  INITIAL_SUPPLIERS,
  INITIAL_EXPENSES,
} from '../mock-data';

interface CafeStoreState {
  settings: CafeSettings;
  categories: Category[];
  menuItems: MenuItem[];
  tables: CafeTable[];
  customers: Customer[];
  orders: Order[];
  inventory: InventoryItem[];
  suppliers: Supplier[];
  expenses: Expense[];
  notifications: NotificationItem[];
  isSyncing: boolean;

  // Supabase cloud sync
  syncWithSupabase: () => Promise<void>;
  resetStore: () => void;

  // Settings
  updateSettings: (settings: Partial<CafeSettings>) => void;

  // Categories & Menu
  addCategory: (cat: Omit<Category, 'id'>) => Promise<void>;
  updateCategory: (id: string, cat: Partial<Category>) => void;
  deleteCategory: (id: string) => Promise<void>;

  addMenuItem: (item: Omit<MenuItem, 'id'>) => Promise<void>;
  updateMenuItem: (id: string, item: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => Promise<void>;
  toggleItemAvailability: (id: string) => Promise<void>;

  // Tables
  addTable: (table: Omit<CafeTable, 'id'>) => Promise<void>;
  updateTable: (id: string, table: Partial<CafeTable>) => void;
  deleteTable: (id: string) => Promise<void>;
  setTableStatus: (id: string, status: TableStatus, currentOrderId?: string) => Promise<void>;

  // Customers
  findCustomerByPhone: (phone: string) => Customer | undefined;
  upsertCustomer: (customerData: Partial<Customer> & { phone: string; name: string }) => Customer;
  deleteCustomer: (id: string) => Promise<void>;

  // Orders
  createOrder: (order: Omit<Order, 'id' | 'order_number' | 'created_at' | 'updated_at'>) => Order;
  addItemsToExistingOrder: (
    orderId: string,
    newItems: OrderItem[],
    additionalTotals: { subtotal: number; cgst: number; sgst: number; taxAmount: number; totalAmount: number }
  ) => Order | undefined;
  transferTableOrder: (fromTableId: string, toTableId: string) => boolean;
  seedPetpoojaTables: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void;
  cancelOrder: (orderId: string, reason: string) => void;

  // Inventory & Expenses
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'updated_at'>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  updateStock: (inventoryId: string, quantityChange: number, notes?: string) => void;
  addExpense: (expense: Omit<Expense, 'id' | 'created_at'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Notifications
  addNotification: (notification: Omit<NotificationItem, 'id' | 'created_at' | 'is_read'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
}

export const useCafeStore = create<CafeStoreState>()(
  persist(
    (set, get) => ({
      settings: INITIAL_CAFE_SETTINGS,
      categories: INITIAL_CATEGORIES,
      menuItems: INITIAL_MENU_ITEMS,
      tables: INITIAL_TABLES,
      customers: INITIAL_CUSTOMERS,
      orders: INITIAL_ORDERS,
      inventory: INITIAL_INVENTORY,
      suppliers: INITIAL_SUPPLIERS,
      expenses: INITIAL_EXPENSES,
      notifications: [],
      isSyncing: false,

      resetStore: () => {
        set({
          settings: INITIAL_CAFE_SETTINGS,
          categories: [],
          menuItems: [],
          tables: [],
          customers: [],
          orders: [],
          inventory: [],
          suppliers: [],
          expenses: [],
          notifications: [],
          isSyncing: false,
        });
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('saas-cafe-management-store-v2');
            localStorage.removeItem('petpooja-cart-store-v2');
          } catch {}
        }
      },

      syncWithSupabase: async () => {
        set({ isSyncing: true });
        try {
          const [catRes, tabRes, menuRes, ordRes, expRes, custRes, setRes] = await Promise.all([
            fetch('/api/categories').then((r) => r.json()).catch(() => ({})),
            fetch('/api/tables').then((r) => r.json()).catch(() => ({})),
            fetch('/api/menu').then((r) => r.json()).catch(() => ({})),
            fetch('/api/orders').then((r) => r.json()).catch(() => ({})),
            fetch('/api/expenses').then((r) => r.json()).catch(() => ({})),
            fetch('/api/customers').then((r) => r.json()).catch(() => ({})),
            fetch('/api/settings').then((r) => r.json()).catch(() => ({})),
          ]);

          set(() => ({
            categories: Array.isArray(catRes.categories) ? catRes.categories : [],
            tables: Array.isArray(tabRes.tables) ? tabRes.tables : [],
            menuItems: Array.isArray(menuRes.menuItems) ? menuRes.menuItems : [],
            orders: Array.isArray(ordRes.orders) ? ordRes.orders : [],
            expenses: Array.isArray(expRes.expenses) ? expRes.expenses : [],
            customers: Array.isArray(custRes.customers) ? custRes.customers : [],
            settings: setRes.settings ? { ...INITIAL_CAFE_SETTINGS, ...setRes.settings } : INITIAL_CAFE_SETTINGS,
            isSyncing: false,
          }));
        } catch (err) {
          console.error('Supabase initial sync error:', err);
          set({ isSyncing: false });
        }
      },

      updateSettings: async (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }));

        try {
          const res = await fetch('/api/settings', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            console.error('Failed to sync settings to DB:', res.status, errData);
          }
        } catch (err) {
          console.error('Failed to sync settings to Supabase:', err);
        }
      },

      addCategory: async (cat) => {
        const tempId = `cat-${Date.now()}`;
        const newCat = { ...cat, id: tempId };
        set((state) => ({
          categories: [...state.categories, newCat],
        }));

        try {
          const res = await fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cat),
          });
          const data = await res.json();
          if (data.category) {
            set((state) => ({
              categories: state.categories.map((c) => (c.id === tempId ? data.category : c)),
            }));
          }
        } catch (err) {
          console.error('Failed to sync category with Supabase:', err);
        }
      },

      updateCategory: (id, updated) => {
        set((state) => ({
          categories: state.categories.map((c) => (c.id === id ? { ...c, ...updated } : c)),
        }));
        // Sync to Supabase
        fetch('/api/categories', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, ...updated }),
        }).catch((err) => console.error('Failed to sync category update to Supabase:', err));
      },

      deleteCategory: async (id) => {
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
        }));
        try {
          await fetch(`/api/categories?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete category from Supabase:', err);
        }
      },

      addMenuItem: async (item) => {
        const tempId = `item-${Date.now()}`;
        const newItem = { ...item, id: tempId };
        set((state) => ({
          menuItems: [...state.menuItems, newItem],
        }));

        try {
          const res = await fetch('/api/menu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item),
          });
          const data = await res.json();
          if (data.menuItem) {
            set((state) => ({
              menuItems: state.menuItems.map((m) => (m.id === tempId ? data.menuItem : m)),
            }));
          }
        } catch (err) {
          console.error('Failed to sync menu item with Supabase:', err);
        }
      },

      updateMenuItem: (id, updated) => {
        set((state) => ({
          menuItems: state.menuItems.map((m) => (m.id === id ? { ...m, ...updated } : m)),
        }));
        // Sync to Supabase
        fetch('/api/menu', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, ...updated }),
        }).catch((err) => console.error('Failed to sync menu item update to Supabase:', err));
      },

      deleteMenuItem: async (id) => {
        set((state) => ({
          menuItems: state.menuItems.filter((m) => m.id !== id),
        }));
        try {
          await fetch(`/api/menu?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete menu item from Supabase:', err);
        }
      },

      toggleItemAvailability: async (id) => {
        const target = get().menuItems.find((m) => m.id === id);
        if (!target) return;
        const newAvail = !target.is_available;

        set((state) => ({
          menuItems: state.menuItems.map((m) =>
            m.id === id ? { ...m, is_available: newAvail } : m
          ),
        }));

        try {
          await fetch('/api/menu', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, is_available: newAvail }),
          });
        } catch (err) {
          console.error('Failed to update menu availability in Supabase:', err);
        }
      },

      addTable: async (table) => {
        const tempId = `tab-${Date.now()}`;
        const newTable = { ...table, id: tempId };
        set((state) => ({
          tables: [...state.tables, newTable],
        }));

        try {
          const res = await fetch('/api/tables', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(table),
          });
          const data = await res.json();
          if (data.limitReached || data.error) {
            // Roll back the table from local store
            set((state) => ({
              tables: state.tables.filter((t) => t.id !== tempId),
            }));
            throw new Error(data.error || 'Table limit reached for your plan.');
          }
          if (data.table) {
            set((state) => ({
              tables: state.tables.map((t) => (t.id === tempId ? data.table : t)),
            }));
          }
        } catch (err: any) {
          // If error thrown or network error, revert local optimistic update if limit was reached
          console.error('Failed to sync table with database:', err);
          throw err;
        }
      },

      updateTable: (id, updated) =>
        set((state) => ({
          tables: state.tables.map((t) => (t.id === id ? { ...t, ...updated } : t)),
        })),

      deleteTable: async (id) => {
        set((state) => ({
          tables: state.tables.filter((t) => t.id !== id),
        }));
        try {
          await fetch(`/api/tables?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete table from Supabase:', err);
        }
      },

      setTableStatus: async (id, status, currentOrderId) => {
        set((state) => ({
          tables: state.tables.map((t) =>
            t.id === id ? { ...t, status, current_order_id: currentOrderId ?? t.current_order_id } : t
          ),
        }));

        try {
          await fetch('/api/tables', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, status, current_order_id: currentOrderId }),
          });
        } catch (err) {
          console.error('Failed to update table status in Supabase:', err);
        }
      },

      findCustomerByPhone: (phone) => {
        const clean = phone.replace(/\D/g, '');
        return get().customers.find((c) => c.phone.replace(/\D/g, '').endsWith(clean));
      },

      upsertCustomer: (data) => {
        const rawDigits = data.phone.replace(/\D/g, '');
        const cleanPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
        const safeName = (data.name || '').trim() || 'Valued Guest';
        const existing = get().findCustomerByPhone(cleanPhone);
        const tempCust: Customer = existing
          ? { ...existing, ...data, name: safeName === 'Valued Guest' && existing.name ? existing.name : safeName, phone: cleanPhone }
          : {
              id: `cust-${Date.now()}`,
              phone: cleanPhone,
              name: safeName,
              email: data.email,
              address: data.address,
              dob: data.dob,
              loyalty_points: data.loyalty_points || 0,
              total_spent: data.total_spent || 0,
              total_orders: data.total_orders || 0,
              last_order_at: data.last_order_at,
            };

        set((state) => ({
          customers: [tempCust, ...state.customers.filter((c) => c.phone !== cleanPhone && c.id !== tempCust.id)],
        }));

        // Sync directly to Supabase cloud
        fetch('/api/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: cleanPhone,
            name: data.name,
            email: data.email,
            address: data.address,
            dob: data.dob,
            loyalty_points: tempCust.loyalty_points,
          }),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res.customer) {
              set((state) => ({
                customers: [
                  res.customer,
                  ...state.customers.filter((c) => c.phone !== cleanPhone && c.id !== tempCust.id && c.id !== res.customer.id),
                ],
              }));
            }
          })
          .catch((err) => console.error('Failed to sync customer to Supabase:', err));

        return tempCust;
      },

      deleteCustomer: async (id: string) => {
        set((state) => ({
          customers: state.customers.filter((c) => c.id !== id),
        }));

        try {
          await fetch(`/api/customers?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete customer:', err);
        }
      },

      createOrder: (orderData) => {
        const state = get();
        const nextOrderNum = state.settings.next_invoice_number;
        const nextKotNum = state.settings.next_kot_number;

        const orderId = `ord-${Date.now()}`;
        const assignedTable = orderData.table || state.tables.find((t) => t.id === orderData.table_id);
        const assignedCustomer =
          orderData.customer ||
          (orderData.customer_id ? state.customers.find((c) => c.id === orderData.customer_id) : undefined);

        const newOrder: Order = {
          ...orderData,
          id: orderId,
          order_number: `${state.settings.invoice_prefix}${nextOrderNum}`,
          kot_number: `${state.settings.kot_prefix}${nextKotNum}`,
          table: assignedTable,
          customer: assignedCustomer,
          customer_id: assignedCustomer?.id || orderData.customer_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        // Advance sequences
        const updatedSettings: CafeSettings = {
          ...state.settings,
          next_invoice_number: nextOrderNum + 1,
          next_kot_number: nextKotNum + 1,
        };

        // If table assigned, mark table as occupied
        let updatedTables = state.tables;
        if (orderData.table_id) {
          updatedTables = state.tables.map((t) =>
            t.id === orderData.table_id ? { ...t, status: 'occupied', current_order_id: orderId } : t
          );
        }

        // Customer loyalty points update if present
        let updatedCustomers = state.customers;
        if (orderData.customer_id) {
          const pointsEarned = Math.round(orderData.total_amount * 0.05); // 5% cashback points
          updatedCustomers = state.customers.map((c) =>
            c.id === orderData.customer_id
              ? {
                  ...c,
                  total_orders: c.total_orders + 1,
                  total_spent: c.total_spent + orderData.total_amount,
                  loyalty_points: c.loyalty_points + pointsEarned,
                  last_order_at: new Date().toISOString(),
                }
              : c
          );
        }

        set({
          orders: [newOrder, ...state.orders],
          settings: updatedSettings,
          tables: updatedTables,
          customers: updatedCustomers,
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: 'New Order Received',
              message: `${newOrder.order_number} (${newOrder.order_type.toUpperCase()}) - ${newOrder.items.length} items`,
              type: 'kot_new',
              is_read: false,
              created_at: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        });

        // Sync directly to Supabase cloud
        fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newOrder),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res.order) {
              set((s) => ({
                orders: s.orders.map((o) =>
                  o.id === orderId
                    ? { ...o, id: res.order.id, order_number: res.order.order_number || o.order_number }
                    : o
                ),
                tables: s.tables.map((t) =>
                  t.current_order_id === orderId ? { ...t, current_order_id: res.order.id } : t
                ),
              }));
            }
          })
          .catch((err) => console.error('Failed to sync order to Supabase:', err));

        return newOrder;
      },

      updateOrderStatus: (orderId, status) =>
        set((state) => {
          const targetOrder = state.orders.find((o) => o.id === orderId);
          let tables = state.tables;
          // If completed or cancelled, free the table if it was dine_in
          if ((status === 'completed' || status === 'cancelled') && targetOrder?.table_id) {
            tables = state.tables.map((t) =>
              t.id === targetOrder.table_id ? { ...t, status: 'available', current_order_id: undefined } : t
            );
          }

          // Sync to Supabase in background with order_number fallback
          fetch('/api/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: orderId,
              order_number: targetOrder?.order_number,
              order_status: status,
            }),
          }).catch((err) => console.error('Failed to sync order status to Supabase:', err));

          return {
            orders: state.orders.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    order_status: status,
                    updated_at: new Date().toISOString(),
                    items: o.items.map((item) => ({ ...item, item_status: status })),
                  }
                : o
            ),
            tables,
          };
        }),

      updatePaymentStatus: (orderId, status) => {
        const targetOrder = get().orders.find((o) => o.id === orderId);
        fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: orderId,
            order_number: targetOrder?.order_number,
            payment_status: status,
          }),
        }).catch((err) => console.error('Failed to sync payment status to Supabase:', err));

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, payment_status: status, updated_at: new Date().toISOString() } : o
          ),
        }));
      },

      cancelOrder: (orderId, reason) =>
        set((state) => {
          const targetOrder = state.orders.find((o) => o.id === orderId);
          let tables = state.tables;
          if (targetOrder?.table_id) {
            tables = state.tables.map((t) =>
              t.id === targetOrder.table_id ? { ...t, status: 'available', current_order_id: undefined } : t
            );
          }

          fetch('/api/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: orderId,
              order_number: targetOrder?.order_number,
              order_status: 'cancelled',
              notes: `Cancelled: ${reason}`,
            }),
          }).catch((err) => console.error('Failed to cancel order in Supabase:', err));

          return {
            orders: state.orders.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    order_status: 'cancelled',
                    notes: o.notes ? `${o.notes} | Cancelled: ${reason}` : `Cancelled: ${reason}`,
                    updated_at: new Date().toISOString(),
                  }
                : o
            ),
            tables,
          };
        }),

      addItemsToExistingOrder: (orderId, newItems, additionalTotals) => {
        const state = get();
        const existing = state.orders.find((o) => o.id === orderId);
        if (!existing) return undefined;

        const updatedItems = [...(existing.items || []), ...newItems];
        const updatedSubtotal = (existing.subtotal || 0) + additionalTotals.subtotal;
        const updatedCgst = (existing.cgst_amount || 0) + additionalTotals.cgst;
        const updatedSgst = (existing.sgst_amount || 0) + additionalTotals.sgst;
        const updatedTax = (existing.tax_amount || 0) + additionalTotals.taxAmount;
        const updatedTotal = (existing.total_amount || 0) + additionalTotals.totalAmount;

        const updatedOrder: Order = {
          ...existing,
          items: updatedItems,
          subtotal: updatedSubtotal,
          cgst_amount: updatedCgst,
          sgst_amount: updatedSgst,
          tax_amount: updatedTax,
          total_amount: updatedTotal,
          updated_at: new Date().toISOString(),
        };

        // Sync to Supabase
        fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: orderId,
            order_number: existing.order_number,
            items: updatedItems,
            subtotal: updatedSubtotal,
            cgst_amount: updatedCgst,
            sgst_amount: updatedSgst,
            tax_amount: updatedTax,
            total_amount: updatedTotal,
          }),
        }).catch((err) => console.error('Failed to update running order in Supabase:', err));

        set((s) => ({
          orders: s.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        }));

        return updatedOrder;
      },

      transferTableOrder: (fromTableId, toTableId) => {
        const state = get();
        const sourceTable = state.tables.find((t) => t.id === fromTableId);
        const targetTable = state.tables.find((t) => t.id === toTableId);
        if (!sourceTable || !targetTable) return false;

        const activeOrder = state.orders.find(
          (o) =>
            (o.table_id === fromTableId || o.table?.id === fromTableId) &&
            o.payment_status === 'unpaid' &&
            o.order_status !== 'cancelled'
        );
        if (!activeOrder) return false;

        const updatedOrder: Order = {
          ...activeOrder,
          table_id: toTableId,
          table: targetTable,
          updated_at: new Date().toISOString(),
        };

        // Sync order table_id update
        fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: activeOrder.id,
            order_number: activeOrder.order_number,
            table_id: toTableId,
          }),
        }).catch((err) => console.error('Failed to update order table in Supabase:', err));

        // Free source table and occupy target table
        const updatedTables = state.tables.map((t) => {
          if (t.id === fromTableId) {
            return { ...t, status: 'available' as TableStatus, current_order_id: undefined };
          }
          if (t.id === toTableId) {
            return { ...t, status: 'occupied' as TableStatus, current_order_id: activeOrder.id };
          }
          return t;
        });

        // Sync table statuses
        fetch('/api/tables', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: fromTableId, status: 'available', current_order_id: null }),
        }).catch(console.error);

        fetch('/api/tables', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: toTableId, status: 'occupied', current_order_id: activeOrder.id }),
        }).catch(console.error);

        set({
          orders: state.orders.map((o) => (o.id === activeOrder.id ? updatedOrder : o)),
          tables: updatedTables,
        });

        return true;
      },

      seedPetpoojaTables: async () => {
        const state = get();
        // AC Tables 1 through 9
        const acTables: Omit<CafeTable, 'id'>[] = Array.from({ length: 9 }, (_, i) => ({
          table_number: `${i + 1}`,
          section_name: 'AC',
          capacity: 4,
          status: 'available' as TableStatus,
          sort_order: i + 1,
        }));

        // Garden Tables 10 through 21
        const gardenTables: Omit<CafeTable, 'id'>[] = Array.from({ length: 12 }, (_, i) => ({
          table_number: `${i + 10}`,
          section_name: 'Garden',
          capacity: 4,
          status: 'available' as TableStatus,
          sort_order: i + 10,
        }));

        const allSeed = [...acTables, ...gardenTables];

        for (const tbl of allSeed) {
          // Check if already exists
          const exists = state.tables.some(
            (t) => t.table_number === tbl.table_number && t.section_name === tbl.section_name
          );
          if (!exists) {
            await get().addTable(tbl);
          }
        }
      },

      addInventoryItem: async (item) => {
        const tempId = `inv-${Date.now()}`;
        const newItem: InventoryItem = {
          ...item,
          id: tempId,
          updated_at: new Date().toISOString(),
        };

        set((state) => ({
          inventory: [...state.inventory, newItem],
        }));

        try {
          const res = await fetch('/api/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item),
          });
          const data = await res.json();
          if (data.item) {
            set((state) => ({
              inventory: state.inventory.map((i) => (i.id === tempId ? data.item : i)),
            }));
          }
        } catch (err) {
          console.error('Failed to sync inventory item to Supabase:', err);
        }
      },

      deleteInventoryItem: async (id) => {
        set((state) => ({
          inventory: state.inventory.filter((i) => i.id !== id),
        }));

        try {
          await fetch(`/api/inventory?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete inventory item from Supabase:', err);
        }
      },

      updateStock: (inventoryId, quantityChange) => {
        const item = get().inventory.find((i) => i.id === inventoryId);
        const newStock = Math.max(0, (item?.current_stock || 0) + quantityChange);

        set((state) => ({
          inventory: state.inventory.map((i) =>
            i.id === inventoryId
              ? {
                  ...i,
                  current_stock: newStock,
                  updated_at: new Date().toISOString(),
                }
              : i
          ),
        }));

        fetch('/api/inventory', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: inventoryId, current_stock: newStock }),
        }).catch((err) => console.error('Failed to update stock in Supabase:', err));
      },

      addExpense: async (expense) => {
        const tempId = `exp-${Date.now()}`;
        const newExp = {
          ...expense,
          id: tempId,
          created_at: new Date().toISOString(),
        };

        set((state) => ({
          expenses: [newExp, ...state.expenses],
        }));

        try {
          const res = await fetch('/api/expenses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(expense),
          });
          const data = await res.json();
          if (data.expense) {
            set((state) => ({
              expenses: state.expenses.map((e) => (e.id === tempId ? data.expense : e)),
            }));
          }
        } catch (err) {
          console.error('Failed to sync expense to Supabase:', err);
        }
      },

      deleteExpense: async (id) => {
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        }));
        try {
          await fetch(`/api/expenses?id=${id}`, { method: 'DELETE' });
        } catch (err) {
          console.error('Failed to delete expense from Supabase:', err);
        }
      },

      addNotification: (notif) =>
        set((state) => ({
          notifications: [
            {
              ...notif,
              id: `notif-${Date.now()}`,
              is_read: false,
              created_at: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
        })),

      clearNotifications: () =>
        set(() => ({
          notifications: [],
        })),
    }),
    {
      name: 'saas-cafe-management-store-v2',
    }
  )
);
