import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MenuItem, MenuItemVariant, Addon, OrderType, Customer, CafeTable } from '@/types';
import { calculateGST } from '../utils';

export interface CartItem {
  id: string; // unique item line id
  menuItem: MenuItem;
  variant?: MenuItemVariant;
  addons: Addon[];
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

export interface HeldOrder {
  id: string;
  heldAt: string;
  orderType: OrderType;
  table?: CafeTable;
  customer?: Customer;
  items: CartItem[];
  discountAmount: number;
  notes?: string;
}

interface PosCartState {
  orderType: OrderType;
  selectedTable?: CafeTable;
  selectedCustomer?: Customer;
  items: CartItem[];
  discountType: 'flat' | 'percentage';
  discountValue: number;
  orderNotes: string;
  heldOrders: HeldOrder[];

  // Actions
  setOrderType: (type: OrderType) => void;
  setSelectedTable: (table?: CafeTable) => void;
  setSelectedCustomer: (customer?: Customer) => void;
  setOrderNotes: (notes: string) => void;
  setDiscount: (type: 'flat' | 'percentage', value: number) => void;

  addItem: (menuItem: MenuItem, variant?: MenuItemVariant, addons?: Addon[], notes?: string) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  updateItemNotes: (cartItemId: string, notes: string) => void;

  holdCurrentOrder: () => boolean;
  resumeHeldOrder: (heldOrderId: string) => void;
  discardHeldOrder: (heldOrderId: string) => void;
  clearCart: () => void;

  // Computed totals helper
  getTotals: (gstRate?: number) => {
    subtotal: number;
    discountAmount: number;
    taxableAmount: number;
    cgst: number;
    sgst: number;
    taxAmount: number;
    roundOff: number;
    totalAmount: number;
    totalItemCount: number;
  };
}

export const usePosCartStore = create<PosCartState>()(
  persist(
    (set, get) => ({
      orderType: 'dine_in',
      selectedTable: undefined,
      selectedCustomer: undefined,
      items: [],
      discountType: 'percentage',
      discountValue: 0,
      orderNotes: '',
      heldOrders: [],

      setOrderType: (type) => set({ orderType: type }),
      setSelectedTable: (table) => set({ selectedTable: table }),
      setSelectedCustomer: (customer) => set({ selectedCustomer: customer }),
      setOrderNotes: (notes) => set({ orderNotes: notes }),
      setDiscount: (type, value) => set({ discountType: type, discountValue: Math.max(0, value) }),

      addItem: (menuItem, variant, addons = [], notes = '') => {
        const state = get();
        const basePrice = variant ? variant.price : menuItem.base_price;
        const addonsPrice = addons.reduce((sum, a) => sum + a.price, 0);
        const unitPrice = basePrice + addonsPrice;

        // Check if identical item already exists (same item, same variant, same addons)
        const addonIds = addons.map((a) => a.id).sort().join(',');
        const existingIdx = state.items.findIndex(
          (ci) =>
            ci.menuItem.id === menuItem.id &&
            ci.variant?.id === variant?.id &&
            ci.addons.map((a) => a.id).sort().join(',') === addonIds
        );

        if (existingIdx > -1) {
          const updated = [...state.items];
          const curr = updated[existingIdx];
          const newQty = curr.quantity + 1;
          updated[existingIdx] = {
            ...curr,
            quantity: newQty,
            subtotal: newQty * curr.unitPrice,
            notes: notes || curr.notes,
          };
          set({ items: updated });
        } else {
          const newItem: CartItem = {
            id: `ci-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            menuItem,
            variant,
            addons,
            quantity: 1,
            unitPrice,
            subtotal: unitPrice,
            notes,
          };
          set({ items: [...state.items, newItem] });
        }
      },

      updateQuantity: (cartItemId, delta) => {
        const state = get();
        const updated = state.items
          .map((item) => {
            if (item.id === cartItemId) {
              const newQty = item.quantity + delta;
              if (newQty <= 0) return null;
              return {
                ...item,
                quantity: newQty,
                subtotal: newQty * item.unitPrice,
              };
            }
            return item;
          })
          .filter(Boolean) as CartItem[];

        set({ items: updated });
      },

      removeItem: (cartItemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== cartItemId),
        }));
      },

      updateItemNotes: (cartItemId, notes) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === cartItemId ? { ...item, notes } : item
          ),
        }));
      },

      holdCurrentOrder: () => {
        const state = get();
        if (state.items.length === 0) return false;

        const totals = state.getTotals();
        const newHeld: HeldOrder = {
          id: `held-${Date.now()}`,
          heldAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          orderType: state.orderType,
          table: state.selectedTable,
          customer: state.selectedCustomer,
          items: state.items,
          discountAmount: totals.discountAmount,
          notes: state.orderNotes,
        };

        set({
          heldOrders: [newHeld, ...state.heldOrders],
          items: [],
          selectedTable: undefined,
          selectedCustomer: undefined,
          discountValue: 0,
          orderNotes: '',
        });
        return true;
      },

      resumeHeldOrder: (heldOrderId) => {
        const state = get();
        const target = state.heldOrders.find((h) => h.id === heldOrderId);
        if (!target) return;

        set({
          orderType: target.orderType,
          selectedTable: target.table,
          selectedCustomer: target.customer,
          items: target.items,
          orderNotes: target.notes || '',
          heldOrders: state.heldOrders.filter((h) => h.id !== heldOrderId),
        });
      },

      discardHeldOrder: (heldOrderId) => {
        set((state) => ({
          heldOrders: state.heldOrders.filter((h) => h.id !== heldOrderId),
        }));
      },

      clearCart: () => {
        set({
          items: [],
          selectedTable: undefined,
          selectedCustomer: undefined,
          discountValue: 0,
          orderNotes: '',
        });
      },

      getTotals: (gstRate = 5) => {
        const state = get();
        const subtotal = state.items.reduce((sum, item) => sum + item.subtotal, 0);
        const totalItemCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

        let discountAmount = 0;
        if (state.discountType === 'percentage') {
          discountAmount = (subtotal * state.discountValue) / 100;
        } else {
          discountAmount = state.discountValue;
        }
        discountAmount = Math.min(subtotal, Math.max(0, discountAmount));

        const taxableAmount = Math.max(0, subtotal - discountAmount);
        const gstResult = calculateGST(taxableAmount, gstRate);

        return {
          subtotal,
          discountAmount,
          taxableAmount,
          cgst: gstResult.cgst,
          sgst: gstResult.sgst,
          taxAmount: gstResult.taxAmount,
          roundOff: gstResult.roundOff,
          totalAmount: gstResult.total,
          totalItemCount,
        };
      },
    }),
    {
      name: 'artisan-pos-cart-session',
    }
  )
);
