'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Utensils,
  Layers,
  ChefHat,
  Receipt,
  User,
  MapPin,
  Clock,
  Sparkles,
  ShoppingBag,
  Percent,
  Check,
  AlertCircle,
  X,
  Coffee,
  CreditCard,
  History,
  ArrowRight,
  ArrowLeft,
  Printer,
  Bike,
  Package,
  Grid,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { usePosCartStore } from '@/lib/store/pos-cart-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { MenuItem, MenuItemVariant, Addon, OrderType, CafeTable, Customer, Order, OrderItem } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { ThermalInvoiceModal } from '@/components/billing/thermal-invoice-modal';
import { KotTicketModal } from '@/components/billing/kot-ticket-modal';
import { PosTableView } from '@/components/pos/table-view';
import { TableMenuModal, ModalCartItem } from '@/components/pos/table-menu-modal';
import { toast } from '@/lib/store/toast-store';

export default function PosPage() {
  const {
    categories,
    menuItems,
    tables,
    customers,
    orders,
    createOrder,
    addItemsToExistingOrder,
    transferTableOrder,
    seedPetpoojaTables,
    addTable,
    upsertCustomer,
    settings,
    syncWithSupabase,
  } = useCafeStore();
  const { currentProfile } = useAuthStore();
  const cart = usePosCartStore();

  // POS Primary View Mode: 'tables' (Petpooja Table Floor Plan) vs 'menu' (Ordering Screen)
  const [posMode, setPosMode] = useState<'tables' | 'menu'>('tables');
  // Currently active running order for the selected table (if occupied)
  const [activeRunningOrder, setActiveRunningOrder] = useState<Order | null>(null);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemForOptions, setSelectedItemForOptions] = useState<MenuItem | null>(null);

  // Selected variant and addons for options dialog
  const [selectedVariant, setSelectedVariant] = useState<MenuItemVariant | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [itemNote, setItemNote] = useState('');

  // Right dock tab: 'cart' vs 'pending_bills'
  const [rightDockTab, setRightDockTab] = useState<'cart' | 'pending_bills'>('cart');
  // Mobile responsive view switcher: 'menu' | 'cart' | 'bills'
  const [mobilePosView, setMobilePosView] = useState<'menu' | 'cart' | 'bills'>('menu');

  // Modals
  const [showTableModal, setShowTableModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [activeCreatedOrder, setActiveCreatedOrder] = useState<Order | null>(null);
  const [kotModalOrder, setKotModalOrder] = useState<Order | null>(null);

  // Table Menu Pop-up Modal State
  const [selectedModalTable, setSelectedModalTable] = useState<CafeTable | null>(null);
  const [showTableMenuModal, setShowTableMenuModal] = useState(false);

  // Customer form state
  const [custPhone, setCustPhone] = useState('');
  const [custName, setCustName] = useState('');

  // Active tables & unpaid orders that need settlement
  const pendingOrders = useMemo(() => {
    return (orders || []).filter(
      (o) => o && o.payment_status === 'unpaid' && o.order_status !== 'cancelled'
    );
  }, [orders]);

  // Keep activeRunningOrder fresh if orders in store change
  useEffect(() => {
    if (activeRunningOrder && (cart.selectedTable || selectedModalTable)) {
      const targetTableId = cart.selectedTable?.id || selectedModalTable?.id;
      const refreshed = orders.find(
        (o) =>
          (o.table_id === targetTableId || o.table?.id === targetTableId) &&
          o.payment_status === 'unpaid' &&
          o.order_status !== 'cancelled' &&
          o.order_status !== 'completed'
      );
      if (refreshed) {
        setActiveRunningOrder(refreshed);
      }
    }
  }, [orders, cart.selectedTable, selectedModalTable, activeRunningOrder]);

  // Table selection from Petpooja Table View: Open Menu Pop-up Modal directly!
  const handleSelectTableFromView = (table: CafeTable, existingOrder?: Order) => {
    setSelectedModalTable(table);
    setActiveRunningOrder(existingOrder || null);
    cart.setSelectedTable(table);
    setShowTableMenuModal(true);
  };

  // Handle Send KOT from Table Menu Modal
  const handleSendKotFromModal = (items: ModalCartItem[], notes?: string) => {
    if (!selectedModalTable || items.length === 0) return;

    const addSubtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const gstRate = (settings.default_cgst_rate || 2.5) + (settings.default_sgst_rate || 2.5);
    const addTax = Math.round(addSubtotal * (gstRate / 100) * 100) / 100;
    const addTotal = addSubtotal + addTax;

    if (activeRunningOrder) {
      // Adding additional items to existing running table order
      const newOrderItems: OrderItem[] = items.map((ci) => ({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: activeRunningOrder.id,
        menu_item_id: ci.menuItem.id,
        variant_id: ci.variant?.id,
        item_name: ci.menuItem.name,
        variant_name: ci.variant?.name,
        unit_price: ci.unitPrice,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
        special_instructions: ci.notes,
        item_status: 'preparing',
      }));

      const updated = addItemsToExistingOrder(activeRunningOrder.id, newOrderItems, {
        subtotal: addSubtotal,
        cgst: addTax / 2,
        sgst: addTax / 2,
        taxAmount: addTax,
        totalAmount: addTotal,
      });

      if (updated) {
        setKotModalOrder({
          ...updated,
          items: newOrderItems,
        });
        toast.kot(updated.kot_number || 'KOT', updated.order_number, updated.table?.table_number);
      }
    } else {
      // Fresh KOT for this table
      const newOrder = createOrder({
        order_type: 'dine_in',
        table_id: selectedModalTable.id,
        table: selectedModalTable,
        staff_id: currentProfile?.id,
        order_status: 'preparing',
        payment_status: 'unpaid',
        subtotal: addSubtotal,
        discount_amount: 0,
        tax_amount: addTax,
        cgst_amount: addTax / 2,
        sgst_amount: addTax / 2,
        round_off: 0,
        total_amount: addTotal,
        notes,
        items: items.map((ci) => ({
          id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          order_id: '',
          menu_item_id: ci.menuItem.id,
          variant_id: ci.variant?.id,
          item_name: ci.menuItem.name,
          variant_name: ci.variant?.name,
          unit_price: ci.unitPrice,
          quantity: ci.quantity,
          subtotal: ci.subtotal,
          special_instructions: ci.notes,
          item_status: 'preparing',
        })),
      });

      setKotModalOrder(newOrder);
      toast.kot(newOrder.kot_number || 'KOT', newOrder.order_number, newOrder.table?.table_number);
    }

    setShowTableMenuModal(false);
    setSelectedModalTable(null);
    setActiveRunningOrder(null);
  };

  // Handle Proceed to Settlement from Table Menu Modal: Opens Bill Settlement Modal!
  const handleProceedToSettlementFromModal = (orderToSettle: Order, newItems?: ModalCartItem[]) => {
    if (activeRunningOrder && newItems && newItems.length > 0) {
      // First append the newly selected items
      const newOrderItems: OrderItem[] = newItems.map((ci) => ({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: activeRunningOrder.id,
        menu_item_id: ci.menuItem.id,
        variant_id: ci.variant?.id,
        item_name: ci.menuItem.name,
        variant_name: ci.variant?.name,
        unit_price: ci.unitPrice,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
        special_instructions: ci.notes,
        item_status: 'preparing',
      }));

      const addSubtotal = newItems.reduce((s, i) => s + i.subtotal, 0);
      const gstRate = (settings.default_cgst_rate || 2.5) + (settings.default_sgst_rate || 2.5);
      const addTax = Math.round(addSubtotal * (gstRate / 100) * 100) / 100;
      const addTotal = addSubtotal + addTax;

      const updated = addItemsToExistingOrder(activeRunningOrder.id, newOrderItems, {
        subtotal: addSubtotal,
        cgst: addTax / 2,
        sgst: addTax / 2,
        taxAmount: addTax,
        totalAmount: addTotal,
      });

      setActiveCreatedOrder(updated || activeRunningOrder);
    } else if (!activeRunningOrder && newItems && newItems.length > 0) {
      // Fresh order directly to settlement: create the order in system
      const addSubtotal = newItems.reduce((s, i) => s + i.subtotal, 0);
      const gstRate = (settings.default_cgst_rate || 2.5) + (settings.default_sgst_rate || 2.5);
      const addTax = Math.round(addSubtotal * (gstRate / 100) * 100) / 100;
      const addTotal = addSubtotal + addTax;

      const newOrder = createOrder({
        order_type: 'dine_in',
        table_id: selectedModalTable?.id,
        table: selectedModalTable || undefined,
        staff_id: currentProfile?.id,
        order_status: 'preparing',
        payment_status: 'unpaid',
        subtotal: addSubtotal,
        discount_amount: 0,
        tax_amount: addTax,
        cgst_amount: addTax / 2,
        sgst_amount: addTax / 2,
        round_off: 0,
        total_amount: addTotal,
        items: newItems.map((ci) => ({
          id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          order_id: '',
          menu_item_id: ci.menuItem.id,
          variant_id: ci.variant?.id,
          item_name: ci.menuItem.name,
          variant_name: ci.variant?.name,
          unit_price: ci.unitPrice,
          quantity: ci.quantity,
          subtotal: ci.subtotal,
          special_instructions: ci.notes,
          item_status: 'preparing',
        })),
      });

      setActiveCreatedOrder(newOrder);
    } else {
      setActiveCreatedOrder(orderToSettle);
    }

    setShowTableMenuModal(false);
    setShowInvoiceModal(true);
  };

  const handleQuickBill = () => {
    cart.setOrderType('dine_in');
    cart.setSelectedTable(undefined);
    setActiveRunningOrder(null);
    cart.clearCart();
    setPosMode('menu');
    setMobilePosView('menu');
  };

  const handleDelivery = () => {
    cart.setOrderType('delivery');
    cart.setSelectedTable(undefined);
    setActiveRunningOrder(null);
    cart.clearCart();
    setPosMode('menu');
    setMobilePosView('menu');
  };

  const handlePickUp = () => {
    cart.setOrderType('takeaway');
    cart.setSelectedTable(undefined);
    setActiveRunningOrder(null);
    cart.clearCart();
    setPosMode('menu');
    setMobilePosView('menu');
  };

  const handlePrintTableBill = (ord: Order) => {
    setActiveCreatedOrder(ord);
    setShowInvoiceModal(true);
  };

  const handleAddTableFromView = async (tableData: {
    table_number: string;
    section_name: string;
    capacity: number;
  }) => {
    await addTable({
      table_number: tableData.table_number,
      section_name: tableData.section_name,
      capacity: tableData.capacity,
      status: 'available',
      sort_order: tables.length + 1,
    });
    toast.success('Table Added', `Table ${tableData.table_number} added in ${tableData.section_name}`);
  };

  const handleSeedTablesFromView = async () => {
    await seedPetpoojaTables();
    toast.success('Standard Tables Created', 'AC Tables 1-9 & Garden Tables 10-21 added');
  };

  const handleTransferOrderFromView = (fromTableId: string, toTableId: string) => {
    const success = transferTableOrder(fromTableId, toTableId);
    if (success) {
      const fromT = tables.find((t) => t.id === fromTableId);
      const toT = tables.find((t) => t.id === toTableId);
      toast.success(
        'Order Moved',
        `Transferred order from Table ${fromT?.table_number || ''} to Table ${toT?.table_number || ''}`
      );
    }
  };

  const handleOpenOrderSettlement = (ord: Order) => {
    setActiveCreatedOrder(ord);
    setShowInvoiceModal(true);
  };

  const handleAddItemsToTable = (ord: Order) => {
    const table = ord.table || tables.find((t) => t.id === ord.table_id);
    const customer = ord.customer || customers.find((c) => c.id === ord.customer_id);

    cart.setOrderType(ord.order_type || 'dine_in');
    if (table) cart.setSelectedTable(table);
    if (customer) cart.setSelectedCustomer(customer);
    setActiveRunningOrder(ord);
    setPosMode('menu');
    setRightDockTab('cart');
    setMobilePosView('menu');
  };

  // Filtered menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category_id === activeCategory;
      const matchQuery =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [menuItems, activeCategory, searchQuery]);

  // POS calculations
  const totals = cart.getTotals(settings.default_cgst_rate + settings.default_sgst_rate);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        const searchInput = document.getElementById('pos-search-input');
        searchInput?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle clicking an item card
  const handleItemClick = (item: MenuItem) => {
    if (!item.is_available) return;

    // If item has variants or addons, open customization dialog
    if ((item.variants && item.variants.length > 0) || (item.addons && item.addons.length > 0)) {
      setSelectedItemForOptions(item);
      setSelectedVariant(item.variants?.find((v) => v.is_default) || item.variants?.[0]);
      setSelectedAddons([]);
      setItemNote('');
    } else {
      // Direct add to cart
      cart.addItem(item);
    }
  };

  const handleConfirmCustomization = () => {
    if (!selectedItemForOptions) return;
    cart.addItem(selectedItemForOptions, selectedVariant, selectedAddons, itemNote);
    setSelectedItemForOptions(null);
  };

  // KOT Generation
  const handleGenerateKot = () => {
    if (cart.items.length === 0) return;

    if (activeRunningOrder) {
      // Adding additional items to existing running table order (Supplementary KOT)
      const newOrderItems: OrderItem[] = cart.items.map((ci) => ({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: activeRunningOrder.id,
        menu_item_id: ci.menuItem.id,
        variant_id: ci.variant?.id,
        item_name: ci.menuItem.name,
        variant_name: ci.variant?.name,
        unit_price: ci.unitPrice,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
        special_instructions: ci.notes,
        item_status: 'preparing',
      }));

      const additionalTotals = {
        subtotal: totals.subtotal,
        cgst: totals.cgst,
        sgst: totals.sgst,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
      };

      const updated = addItemsToExistingOrder(activeRunningOrder.id, newOrderItems, additionalTotals);
      cart.clearCart();
      if (updated) {
        setKotModalOrder({
          ...updated,
          items: newOrderItems, // Print supplementary KOT with newly added items
        });
        toast.kot(updated.kot_number || 'KOT', updated.order_number, updated.table?.table_number);
      }
      setPosMode('tables');
      setActiveRunningOrder(null);
      return;
    }

    // Fresh order
    const newOrder = createOrder({
      order_type: cart.orderType,
      table_id: cart.selectedTable?.id,
      table: cart.selectedTable,
      customer_id: cart.selectedCustomer?.id,
      customer: cart.selectedCustomer,
      staff_id: currentProfile?.id,
      order_status: 'preparing',
      payment_status: 'unpaid',
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      cgst_amount: totals.cgst,
      sgst_amount: totals.sgst,
      round_off: totals.roundOff,
      total_amount: totals.totalAmount,
      notes: cart.orderNotes,
      items: cart.items.map((ci) => ({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: '',
        menu_item_id: ci.menuItem.id,
        variant_id: ci.variant?.id,
        item_name: ci.menuItem.name,
        variant_name: ci.variant?.name,
        unit_price: ci.unitPrice,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
        special_instructions: ci.notes,
        item_status: 'preparing',
      })),
    });

    setActiveCreatedOrder(newOrder);
    cart.clearCart();
    setKotModalOrder(newOrder);
    toast.kot(newOrder.kot_number || 'KOT', newOrder.order_number, newOrder.table?.table_number);
    setPosMode('tables');
    setActiveRunningOrder(null);
  };

  // Direct Settle & Bill
  const handleSettleAndBill = () => {
    if (cart.items.length === 0 && !activeRunningOrder) return;

    if (activeRunningOrder) {
      if (cart.items.length > 0) {
        // First append newly punched items to the order
        const newOrderItems: OrderItem[] = cart.items.map((ci) => ({
          id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          order_id: activeRunningOrder.id,
          menu_item_id: ci.menuItem.id,
          variant_id: ci.variant?.id,
          item_name: ci.menuItem.name,
          variant_name: ci.variant?.name,
          unit_price: ci.unitPrice,
          quantity: ci.quantity,
          subtotal: ci.subtotal,
          special_instructions: ci.notes,
          item_status: 'preparing',
        }));

        const additionalTotals = {
          subtotal: totals.subtotal,
          cgst: totals.cgst,
          sgst: totals.sgst,
          taxAmount: totals.taxAmount,
          totalAmount: totals.totalAmount,
        };

        const updated = addItemsToExistingOrder(activeRunningOrder.id, newOrderItems, additionalTotals);
        cart.clearCart();
        setActiveCreatedOrder(updated || activeRunningOrder);
      } else {
        setActiveCreatedOrder(activeRunningOrder);
      }
      setShowInvoiceModal(true);
      return;
    }

    // Fresh order
    const newOrder = createOrder({
      order_type: cart.orderType,
      table_id: cart.selectedTable?.id,
      table: cart.selectedTable,
      customer_id: cart.selectedCustomer?.id,
      customer: cart.selectedCustomer,
      staff_id: currentProfile?.id,
      order_status: 'preparing',
      payment_status: 'unpaid',
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      tax_amount: totals.taxAmount,
      cgst_amount: totals.cgst,
      sgst_amount: totals.sgst,
      round_off: totals.roundOff,
      total_amount: totals.totalAmount,
      notes: cart.orderNotes,
      items: cart.items.map((ci) => ({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: '',
        menu_item_id: ci.menuItem.id,
        variant_id: ci.variant?.id,
        item_name: ci.menuItem.name,
        variant_name: ci.variant?.name,
        unit_price: ci.unitPrice,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
        special_instructions: ci.notes,
        item_status: 'preparing',
      })),
    });

    setActiveCreatedOrder(newOrder);
    setShowInvoiceModal(true);
    cart.clearCart();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden select-none relative">
      {/* View 1: Petpooja Table View Floor Plan */}
      {posMode === 'tables' ? (
        <PosTableView
          tables={tables}
          orders={orders}
          onSelectTable={handleSelectTableFromView}
          onQuickBill={handleQuickBill}
          onDelivery={handleDelivery}
          onPickUp={handlePickUp}
          onPrintBill={handlePrintTableBill}
          onAddTable={handleAddTableFromView}
          onSeedTables={handleSeedTablesFromView}
          onTransferOrder={handleTransferOrderFromView}
          onRefresh={syncWithSupabase}
        />
      ) : (
        /* View 2: Menu Catalog & Shopping Cart Split */
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {/* Mobile Top View Switcher (Visible on screens < lg) */}
          <div className="lg:hidden flex bg-amber-100/70 border-b border-amber-200 p-1.5 gap-1 shrink-0">
            <button
              onClick={() => setMobilePosView('menu')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mobilePosView === 'menu'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white/50'
              }`}
            >
              ☕ Menu ({filteredItems.length})
            </button>
            <button
              onClick={() => {
                setRightDockTab('cart');
                setMobilePosView('cart');
              }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                mobilePosView === 'cart'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white/50'
              }`}
            >
              🛒 Cart {cart.items.length > 0 && `(${cart.items.length})`}
            </button>
            <button
              onClick={() => {
                setRightDockTab('pending_bills');
                setMobilePosView('bills');
              }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                mobilePosView === 'bills'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-zinc-700 hover:bg-white/50'
              }`}
            >
              ⚡ Bills {pendingOrders.length > 0 && `(${pendingOrders.length})`}
            </button>
          </div>

          {/* =========================================================================
              LEFT SECTION: MENU CATALOG & SEARCH
          ========================================================================= */}
          <div className={`flex-1 flex flex-col border-r border-amber-200/60 bg-[#FDFBF7] overflow-hidden ${mobilePosView !== 'menu' ? 'hidden lg:flex' : 'flex'}`}>
            {/* Top Navigation Bar: Return to Table View & Current Context */}
            <div className="bg-amber-100/90 border-b border-amber-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setPosMode('tables');
                    setActiveRunningOrder(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 text-amber-950 font-bold text-xs border border-amber-300 shadow-2xs flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>← Table View</span>
                </button>

                {cart.orderType === 'dine_in' && cart.selectedTable ? (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 shadow-2xs">
                    <Utensils className="w-3.5 h-3.5" />
                    Table {cart.selectedTable.table_number} ({cart.selectedTable.section_name || 'AC'})
                  </span>
                ) : cart.orderType === 'delivery' ? (
                  <span className="px-2.5 py-1 rounded-lg bg-[#7A242B] text-white font-bold text-xs flex items-center gap-1.5">
                    <Bike className="w-3.5 h-3.5" />
                    Delivery Order
                  </span>
                ) : cart.orderType === 'takeaway' ? (
                  <span className="px-2.5 py-1 rounded-lg bg-[#7A242B] text-white font-bold text-xs flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    Pick Up / Takeaway
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-white font-bold text-xs">
                    Quick Walk-In Bill
                  </span>
                )}

                {activeRunningOrder && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#FFF3CD] text-amber-950 font-bold text-xs border border-amber-400 flex items-center gap-1 shadow-2xs">
                    <Clock className="w-3 h-3 text-amber-700" />
                    Running KOT ({formatCurrency(activeRunningOrder.total_amount)})
                  </span>
                )}
              </div>

              {/* View Switcher Toggle */}
              <div className="flex items-center gap-1 text-xs">
                <button
                  onClick={() => {
                    setPosMode('tables');
                    setActiveRunningOrder(null);
                  }}
                  className="px-2.5 py-1 rounded-lg font-bold text-zinc-700 hover:bg-white/70 transition-colors"
                >
                  🪑 Tables
                </button>
                <span className="text-zinc-300">|</span>
                <span className="px-2.5 py-1 rounded-lg bg-white text-amber-950 border border-amber-300 font-bold shadow-2xs">
                  ☕ Menu Catalog
                </span>
              </div>
            </div>
        {/* Top Filter Bar */}
        <div className="p-4 bg-white border-b border-amber-100 flex items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
            <Input
              id="pos-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coffee, panini, pizza... (Press F2)"
              className="pl-9 h-10 bg-zinc-50 border-zinc-200 text-xs rounded-xl focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Stats Pill */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-zinc-600">
            <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 font-bold">
              {filteredItems.length} Items Available
            </span>
          </div>
        </div>

        {/* Category Horizontal Scrolling Tabs */}
        <div className="bg-white border-b border-amber-100/70 px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
              activeCategory === 'all'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            All Items
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Live Running Tables & Pending Settlements Alert Strip */}
        {pendingOrders.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar shadow-inner">
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="flex h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-xs font-bold text-amber-950 flex items-center gap-1">
                <Receipt className="w-3.5 h-3.5 text-amber-700" />
                Active Tables & Pending Bills ({pendingOrders.length}):
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {pendingOrders.map((ord) => {
                const label = ord.table ? `Table ${ord.table.table_number}` : ord.order_type.toUpperCase();
                return (
                  <div
                    key={ord.id}
                    className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-amber-300 text-xs shadow-sm flex-shrink-0"
                  >
                    <span className="font-bold text-zinc-900">{label}</span>
                    <span className="font-mono font-bold text-amber-900">
                      {formatCurrency(ord.total_amount)}
                    </span>
                    <button
                      onClick={() => handleOpenOrderSettlement(ord)}
                      className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shadow-sm transition-colors flex items-center gap-1"
                      title="Settle bill & WhatsApp invoice"
                    >
                      <CreditCard className="w-3 h-3" />
                      Settle
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setRightDockTab('pending_bills')}
              className="text-xs font-bold text-amber-800 hover:text-amber-950 flex-shrink-0 underline whitespace-nowrap pl-2"
            >
              View All ({pendingOrders.length}) →
            </button>
          </div>
        )}

        {/* Menu Items Grid */}
        <div className="flex-1 p-4 overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-amber-200/60 rounded-2xl bg-white max-w-md mx-auto my-12">
              <Coffee className="w-12 h-12 text-amber-300 mb-3" />
              <h3 className="text-sm font-bold text-zinc-800">No Menu Items Yet</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                {searchQuery
                  ? `No items match "${searchQuery}"`
                  : 'Your menu catalog is ready for live items. Add your coffee and food items to begin taking cashier orders.'}
              </p>
              <a href="/menu" className="mt-4 inline-flex items-center justify-center font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-700 h-8 px-3 text-xs gap-1.5 shadow-sm">
                Go to Menu Management
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredItems.map((item) => {
                const hasOptions =
                  (item.variants && item.variants.length > 0) || (item.addons && item.addons.length > 0);

                return (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`group relative flex flex-col justify-between p-3 rounded-xl border bg-white transition-all cursor-pointer ${
                      item.is_available
                        ? 'border-amber-100/80 hover:border-amber-500 hover:shadow-md hover:-translate-y-0.5'
                        : 'border-zinc-200 opacity-50 cursor-not-allowed bg-zinc-50'
                    }`}
                  >
                    {/* Top Veg/Non-veg & Price */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        {/* Indian Veg / Non-Veg Green/Red Dot Icon */}
                        <span
                          className={`inline-flex items-center justify-center w-3.5 h-3.5 border rounded-sm ${
                            item.is_veg
                              ? 'border-emerald-600 bg-white'
                              : 'border-rose-600 bg-white'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                        </span>

                        <span className="font-mono font-bold text-xs text-amber-900">
                          {formatCurrency(item.base_price)}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-zinc-900 group-hover:text-amber-800 line-clamp-2 leading-snug">
                        {item.name}
                      </h4>

                      {item.description && (
                        <p className="text-[10px] text-zinc-500 line-clamp-2 mt-1">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Options or Direct Add */}
                    <div className="pt-2 mt-2 border-t border-zinc-100 flex items-center justify-between text-[10px]">
                      {hasOptions ? (
                        <span className="text-amber-700 font-semibold flex items-center gap-0.5">
                          <Sparkles className="w-3 h-3" /> Customise
                        </span>
                      ) : (
                        <span className="text-zinc-400 group-hover:text-amber-700 font-semibold">
                          + Quick Add
                        </span>
                      )}

                      <span className="text-[9px] text-zinc-400 font-mono">{item.sku || ''}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Bottom Cart Bar for Mobile */}
        {cart.items.length > 0 && mobilePosView === 'menu' && (
          <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 p-3 pointer-events-none">
            <button
              onClick={() => {
                setRightDockTab('cart');
                setMobilePosView('cart');
              }}
              className="pointer-events-auto w-full bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl p-3 shadow-2xl flex items-center justify-between border border-amber-500/50 active:scale-98 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/25 flex items-center justify-center font-bold text-xs font-mono">
                  {cart.items.length}
                </span>
                <span className="text-xs font-bold truncate max-w-[150px]">
                  {cart.selectedTable ? `Table ${cart.selectedTable.table_number}` : 'Current Cart'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-black font-mono">
                <span>{formatCurrency(totals.totalAmount)}</span>
                <span className="bg-white/20 px-2 py-0.5 rounded-lg font-bold font-sans">Checkout →</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* =========================================================================
          RIGHT SECTION: SHOPPING CART & RUNNING BILLS DOCK
      ========================================================================= */}
      <div className={`w-full lg:w-96 flex-shrink-0 bg-white flex flex-col h-full border-l border-amber-200/80 shadow-lg ${mobilePosView === 'menu' ? 'hidden lg:flex' : 'flex'}`}>
        {/* Mobile Back to Menu Header Button */}
        <div className="lg:hidden p-2.5 bg-amber-50/90 border-b border-amber-200 flex items-center justify-between">
          <button
            onClick={() => setMobilePosView('menu')}
            className="flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-white px-3 py-1.5 rounded-xl border border-amber-300 shadow-2xs active:scale-95 transition-all"
          >
            ← Back to Menu Catalog
          </button>
          <span className="text-xs font-bold text-zinc-600">
            {rightDockTab === 'cart' ? 'Order Cart' : `Active Bills (${pendingOrders.length})`}
          </span>
        </div>
        {/* Right Section Header Tab Switcher */}
        <div className="flex border-b border-amber-200 bg-amber-50/80 p-1.5 gap-1.5">
          <button
            onClick={() => setRightDockTab('cart')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              rightDockTab === 'cart'
                ? 'bg-white text-amber-950 shadow-sm border border-amber-200'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-white/50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-700" />
            <span>Current Cart</span>
            {cart.items.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center">
                {cart.items.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setRightDockTab('pending_bills')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              rightDockTab === 'pending_bills'
                ? 'bg-white text-amber-950 shadow-sm border border-amber-200'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-white/50'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-amber-700" />
            <span>Active Bills</span>
            {pendingOrders.length > 0 ? (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse">
                {pendingOrders.length}
              </span>
            ) : (
              <span className="w-4 h-4 rounded-full bg-zinc-200 text-zinc-600 text-[10px] flex items-center justify-center">
                0
              </span>
            )}
          </button>
        </div>

        {rightDockTab === 'cart' ? (
          <>
            {/* Order Type Switcher & Table Selector */}
            <div className="p-3 bg-amber-50/60 border-b border-amber-100 space-y-2">
              {/* Order Type Pills */}
              <div className="grid grid-cols-3 gap-1 bg-zinc-200/80 p-0.5 rounded-lg">
                {(
                  [
                    { type: 'dine_in', label: 'Dine-In' },
                    { type: 'takeaway', label: 'Takeaway' },
                    { type: 'delivery', label: 'Delivery' },
                  ] as const
                ).map((ot) => (
                  <button
                    key={ot.type}
                    onClick={() => cart.setOrderType(ot.type)}
                    className={`py-1 text-xs font-bold rounded-md transition-all ${
                      cart.orderType === ot.type
                        ? 'bg-white text-amber-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {ot.label}
                  </button>
                ))}
              </div>

              {/* Table & Customer Row */}
              <div className="flex gap-2">
                {/* Table Selector (if Dine-In) */}
                {cart.orderType === 'dine_in' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTableModal(true)}
                    className="flex-1 text-xs h-8 justify-between border-amber-200 bg-white"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Utensils className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                      <span className="truncate">
                        {cart.selectedTable ? `Table ${cart.selectedTable.table_number}` : 'Select Table'}
                      </span>
                    </div>
                  </Button>
                )}

                {/* Customer Selector */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (cart.selectedCustomer) {
                      setCustPhone(cart.selectedCustomer.phone);
                      setCustName(cart.selectedCustomer.name);
                    }
                    setShowCustomerModal(true);
                  }}
                  className="flex-1 text-xs h-8 justify-between border-amber-200 bg-white"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                    <span className="truncate">
                      {cart.selectedCustomer
                        ? `${cart.selectedCustomer.name} (${cart.selectedCustomer.phone})`
                        : 'Select Customer'}
                    </span>
                  </div>
                </Button>
              </div>
            </div>

            {/* Active Running Order Placed Items Strip */}
            {activeRunningOrder && (
              <div className="bg-amber-50/90 border-b border-amber-200 p-2.5 space-y-1.5 text-xs shrink-0">
                <div className="flex items-center justify-between font-bold text-amber-950">
                  <span className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Table Active Items ({activeRunningOrder.items?.length || 0}):
                  </span>
                  <span className="font-mono text-amber-900 font-black">
                    {formatCurrency(activeRunningOrder.total_amount)}
                  </span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-zinc-600 pr-1">
                  {activeRunningOrder.items?.map((it, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center bg-white/80 px-2 py-1 rounded border border-amber-200/70 shadow-2xs"
                    >
                      <span className="truncate max-w-[170px]">
                        {it.quantity}x {it.item_name}
                      </span>
                      <span className="font-mono font-semibold">₹{it.subtotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-zinc-100">
              {activeRunningOrder && (
                <div className="pb-1 text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                  <Plus className="w-3 h-3" />
                  New Items to Add:
                </div>
              )}

              {cart.items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                  <ShoppingBag className="w-12 h-12 stroke-[1.2] text-zinc-300 mb-2" />
                  <p className="text-xs font-semibold text-zinc-600">
                    {activeRunningOrder ? 'No new items added yet' : 'Cart is empty'}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Click any coffee or food item to add to ticket
                  </p>
                  {pendingOrders.length > 0 && !activeRunningOrder && (
                    <button
                      onClick={() => setRightDockTab('pending_bills')}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold hover:bg-amber-200 transition-colors"
                    >
                      ⚡ View {pendingOrders.length} Active Tables & Bills
                    </button>
                  )}
                </div>
              ) : (
                cart.items.map((ci) => (
                  <div key={ci.id} className="pt-2 first:pt-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h5 className="font-bold text-xs text-zinc-900 leading-tight">
                          {ci.menuItem.name}
                        </h5>
                        {ci.variant && (
                          <span className="text-[10px] text-zinc-500 font-medium">
                            Size: {ci.variant.name}
                          </span>
                        )}
                        {ci.addons.length > 0 && (
                          <p className="text-[10px] text-amber-800 font-medium">
                            + {ci.addons.map((a) => a.name).join(', ')}
                          </p>
                        )}
                        {ci.notes && (
                          <p className="text-[10px] text-zinc-400 italic">Note: {ci.notes}</p>
                        )}
                      </div>

                      <span className="font-mono font-bold text-xs text-zinc-900">
                        {formatCurrency(ci.subtotal)}
                      </span>
                    </div>

                    {/* Quantity Controls & Remove */}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 bg-zinc-100 rounded-lg p-0.5 border border-zinc-200">
                        <button
                          onClick={() => cart.updateQuantity(ci.id, -1)}
                          className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-zinc-600 transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold font-mono text-xs w-4 text-center">
                          {ci.quantity}
                        </span>
                        <button
                          onClick={() => cart.updateQuantity(ci.id, 1)}
                          className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-zinc-600 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => cart.removeItem(ci.id)}
                        className="text-zinc-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Financial Summary & Bill Actions */}
            {(cart.items.length > 0 || activeRunningOrder) && (
              <div className="p-3 bg-zinc-50 border-t border-zinc-200 space-y-2">
                {/* Subtotal, Discount & Taxes */}
                <div className="space-y-1 text-xs">
                  {activeRunningOrder && (
                    <div className="flex justify-between text-zinc-600">
                      <span>Previous Running KOT:</span>
                      <span className="font-mono font-semibold">
                        {formatCurrency(activeRunningOrder.total_amount)}
                      </span>
                    </div>
                  )}

                  {cart.items.length > 0 && (
                    <>
                      <div className="flex justify-between text-zinc-600">
                        <span>New Items Subtotal ({totals.totalItemCount}):</span>
                        <span className="font-mono font-semibold">{formatCurrency(totals.subtotal)}</span>
                      </div>

                      <div className="flex justify-between text-zinc-600">
                        <button
                          onClick={() => setShowDiscountModal(true)}
                          className="text-amber-800 hover:underline flex items-center gap-1 font-semibold"
                        >
                          <Percent className="w-3 h-3" /> Apply Discount
                        </button>
                        <span className="font-mono font-semibold text-emerald-600">
                          - {formatCurrency(totals.discountAmount)}
                        </span>
                      </div>

                      <div className="flex justify-between text-[11px] text-zinc-500">
                        <span>GST ({settings.default_cgst_rate + settings.default_sgst_rate}%):</span>
                        <span className="font-mono font-semibold">{formatCurrency(totals.taxAmount)}</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between font-bold text-sm text-zinc-900 pt-1.5 border-t border-zinc-200">
                    <span>Grand Total:</span>
                    <span className="font-mono text-base text-amber-950 font-black">
                      {formatCurrency((activeRunningOrder?.total_amount || 0) + totals.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Hold Order & Clear Cart */}
                {cart.items.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => cart.holdCurrentOrder()}
                      className="flex-1 text-xs h-8 border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100"
                    >
                      <Layers className="w-3.5 h-3.5 mr-1 text-amber-700" />
                      Hold Order
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => cart.clearCart()}
                      className="text-xs h-8 text-zinc-400 hover:text-rose-600"
                    >
                      Clear
                    </Button>
                  </div>
                )}

                {/* Primary Order Submission Actions */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleGenerateKot}
                    disabled={cart.items.length === 0}
                    className="text-xs font-bold border border-amber-300"
                  >
                    <ChefHat className="w-4 h-4 mr-1.5 text-amber-800" />
                    {activeRunningOrder ? '+ Add KOT' : 'Send KOT'}
                  </Button>

                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleSettleAndBill}
                    className="text-xs font-bold shadow-md shadow-amber-600/20"
                  >
                    <Receipt className="w-4 h-4 mr-1.5" />
                    Settle & Bill
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* =========================================================================
              ACTIVE TABLES & PENDING BILLS LIST VIEW
          ========================================================================= */
          <div className="flex-1 flex flex-col overflow-hidden bg-zinc-50/50">
            <div className="p-3 bg-white border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-zinc-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Running Tables & Unsettled Bills
                </h4>
                <p className="text-[10px] text-zinc-500">
                  Directly settle payment or add items without leaving POS
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-mono font-bold text-xs">
                {pendingOrders.length} Live
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {pendingOrders.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                  <Check className="w-12 h-12 stroke-[1.5] text-emerald-500 mb-2 p-2 bg-emerald-50 rounded-full" />
                  <p className="text-xs font-bold text-zinc-700">All Bills Settled!</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 max-w-[200px]">
                    No tables are waiting for payment right now. Take a new order from the cart.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRightDockTab('cart')}
                    className="mt-3 text-xs"
                  >
                    Go to Cart
                  </Button>
                </div>
              ) : (
                pendingOrders.map((ord) => {
                  const tableLabel = ord.table
                    ? `Table ${ord.table.table_number}`
                    : ord.order_type.toUpperCase();
                  const custLabel = ord.customer
                    ? `${ord.customer.name} (${ord.customer.phone})`
                    : 'Walk-in Guest';

                  return (
                    <div
                      key={ord.id}
                      className="bg-white rounded-xl border border-amber-200/90 shadow-sm p-3 space-y-2 hover:border-amber-400 transition-all"
                    >
                      {/* Top Header */}
                      <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-xs text-zinc-900 bg-amber-100/80 px-2 py-0.5 rounded">
                            {tableLabel}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-500 font-semibold">
                            {ord.order_number}
                          </span>
                        </div>

                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-orange-900">
                          {ord.order_status}
                        </span>
                      </div>

                      {/* Guest & Time Info */}
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span className="truncate max-w-[180px] font-medium text-zinc-700">
                          👤 {custLabel}
                        </span>
                        <span className="text-[10px]">
                          {new Date(ord.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Items Summary */}
                      <div className="bg-zinc-50 rounded-lg p-2 text-[11px] text-zinc-600 space-y-1">
                        {(ord.items || []).map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span className="truncate max-w-[190px]">
                              {it.quantity}x {it.item_name}
                            </span>
                            <span className="font-mono font-semibold">
                              ₹{it.subtotal.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Bill Total & Action Buttons */}
                      <div className="pt-1 flex items-center justify-between border-t border-zinc-100">
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Total Due</span>
                          <span className="font-mono font-black text-sm text-amber-950">
                            {formatCurrency(ord.total_amount)}
                          </span>
                        </div>

                        <div className="flex gap-1.5">
                          {ord.table && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddItemsToTable(ord)}
                              className="h-7 text-[11px] px-2 text-zinc-700"
                              title="Add more items to this table"
                            >
                              <Plus className="w-3 h-3 mr-0.5" />
                              Add Items
                            </Button>
                          )}

                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenOrderSettlement(ord)}
                            className="h-7 text-[11px] px-3 font-bold shadow-sm"
                            title="Settle payment, print bill or send WhatsApp PDF"
                          >
                            <CreditCard className="w-3 h-3 mr-1" />
                            Settle Bill
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )}

      {/* =========================================================================
          MODAL 1: ITEM CUSTOMIZATION & ADDONS
      ========================================================================= */}
      {selectedItemForOptions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-sm text-zinc-900">{selectedItemForOptions.name}</h3>
                <p className="text-xs text-zinc-500">Select portion size and recipe add-ons</p>
              </div>
              <button
                onClick={() => setSelectedItemForOptions(null)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Portion Variants (if any) */}
            {selectedItemForOptions.variants && selectedItemForOptions.variants.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">Portion / Size</label>
                <div className="grid grid-cols-2 gap-2">
                  {selectedItemForOptions.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-between ${
                        selectedVariant?.id === v.id
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="font-mono">{formatCurrency(v.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Addons (if any) */}
            {selectedItemForOptions.addons && selectedItemForOptions.addons.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">Add-ons & Upgrades</label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {selectedItemForOptions.addons.map((addon) => {
                    const isChecked = selectedAddons.some((a) => a.id === addon.id);
                    return (
                      <div
                        key={addon.id}
                        onClick={() => {
                          if (isChecked) {
                            setSelectedAddons(selectedAddons.filter((a) => a.id !== addon.id));
                          } else {
                            setSelectedAddons([...selectedAddons, addon]);
                          }
                        }}
                        className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                          isChecked
                            ? 'border-amber-600 bg-amber-50 text-amber-900'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        <span className="font-medium">{addon.name}</span>
                        <span className="font-mono font-bold">+ {formatCurrency(addon.price)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Special Instructions Note */}
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Kitchen Instructions (Less sweet, oat milk extra hot, etc.)
              </label>
              <Input
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="e.g. Extra hot, no sugar"
                className="text-xs h-9"
              />
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
              <span className="font-mono font-black text-sm text-zinc-900">
                Total: {formatCurrency(
                  (selectedVariant ? selectedVariant.price : selectedItemForOptions.base_price) +
                    selectedAddons.reduce((s, a) => s + a.price, 0)
                )}
              </span>
              <Button variant="primary" size="sm" onClick={handleConfirmCustomization}>
                Add to Cart
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: TABLE SELECTION (Dine-in Floor Plan)
      ========================================================================= */}
      {showTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Select Cafe Table</h3>
              <button onClick={() => setShowTableModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-96 overflow-y-auto p-1">
              {tables.map((tbl) => {
                const isSelected = cart.selectedTable?.id === tbl.id;
                const activeOrder = pendingOrders.find(
                  (o) => o.table_id === tbl.id || o.table?.id === tbl.id
                );

                return (
                  <div
                    key={tbl.id}
                    className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50 text-amber-900 ring-2 ring-amber-500'
                        : tbl.status === 'occupied'
                        ? 'border-rose-300 bg-rose-50/70 text-rose-950 shadow-sm'
                        : tbl.status === 'reserved'
                        ? 'border-amber-200 bg-amber-50/50 text-amber-800'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm">{tbl.table_number}</span>
                        <span
                          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            tbl.status === 'available'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tbl.status === 'occupied'
                              ? 'bg-rose-200 text-rose-900'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {tbl.status}
                        </span>
                      </div>
                      <span className="text-[10px] text-zinc-500 block mt-0.5">
                        Capacity: {tbl.capacity} Pax
                      </span>

                      {activeOrder && (
                        <div className="mt-2 p-1.5 rounded bg-white/90 border border-rose-200 text-left space-y-0.5">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-mono text-zinc-500">{activeOrder.order_number}</span>
                            <span className="font-mono font-black text-rose-900 text-xs">
                              {formatCurrency(activeOrder.total_amount)}
                            </span>
                          </div>
                          {activeOrder.customer && (
                            <p className="text-[9px] text-zinc-600 truncate">
                              👤 {activeOrder.customer.name}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-zinc-200/60 flex gap-1.5">
                      {activeOrder ? (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowTableModal(false);
                              handleOpenOrderSettlement(activeOrder);
                            }}
                            className="flex-1 h-7 text-[10px] font-bold px-1"
                          >
                            <CreditCard className="w-3 h-3 mr-0.5" />
                            Settle Bill
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              cart.setSelectedTable(tbl);
                              if (activeOrder.customer) cart.setSelectedCustomer(activeOrder.customer);
                              setShowTableModal(false);
                            }}
                            className="h-7 text-[10px] px-2 bg-white"
                            title="Add more items to this table"
                          >
                            Add Items
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            cart.setSelectedTable(tbl);
                            setShowTableModal(false);
                          }}
                          className="w-full h-7 text-[10px] font-semibold bg-white"
                        >
                          Select Table
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: CUSTOMER SELECTION / QUICK ADD
      ========================================================================= */}
      {showCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Customer Lookup & Loyalty</h3>
              <button onClick={() => setShowCustomerModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Customer Mobile Number (10 Digits) *
                </label>
                <Input
                  value={custPhone}
                  onChange={(e) => {
                    const phone = e.target.value;
                    setCustPhone(phone);
                    // Search if existing
                    const found = customers.find((c) => c.phone.includes(phone));
                    if (found) {
                      setCustName(found.name);
                    }
                  }}
                  placeholder="e.g. 9820012345"
                  className="text-xs font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Customer Name *
                </label>
                <Input
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomerModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const cleanPhone = custPhone.replace(/\D/g, '');
                    if (!cleanPhone || cleanPhone.length < 10) {
                      toast.error('Invalid Mobile Number', 'Please enter a valid 10-digit mobile number');
                      return;
                    }
                    const finalName = custName.trim() || 'Valued Guest';
                    const cust = upsertCustomer({ phone: cleanPhone, name: finalName });
                    cart.setSelectedCustomer(cust);
                    setShowCustomerModal(false);
                  }}
                >
                  Confirm & Link Customer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: DISCOUNT
      ========================================================================= */}
      {showDiscountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xs w-full p-5 space-y-3 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-1 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Apply Discount</h3>
              <button onClick={() => setShowDiscountModal(false)} className="text-zinc-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  onClick={() => cart.setDiscount('percentage', 10)}
                  className="flex-1 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold"
                >
                  10% OFF
                </button>
                <button
                  onClick={() => cart.setDiscount('percentage', 20)}
                  className="flex-1 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold"
                >
                  20% OFF
                </button>
                <button
                  onClick={() => cart.setDiscount('flat', 50)}
                  className="flex-1 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold"
                >
                  ₹50 Flat
                </button>
              </div>

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => {
                    cart.setDiscount('flat', 0);
                    setShowDiscountModal(false);
                  }}
                >
                  Remove Discount
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4.5: TABLE MENU POP-UP MODAL (Quick Order & Settlement)
      ========================================================================= */}
      {showTableMenuModal && selectedModalTable && (
        <TableMenuModal
          table={selectedModalTable}
          existingOrder={activeRunningOrder}
          menuItems={menuItems}
          categories={categories}
          settings={settings}
          isOpen={showTableMenuModal}
          onClose={() => {
            setShowTableMenuModal(false);
            setSelectedModalTable(null);
            setActiveRunningOrder(null);
          }}
          onSendKot={handleSendKotFromModal}
          onProceedToSettlement={handleProceedToSettlementFromModal}
        />
      )}

      {/* =========================================================================
          MODAL 5: THERMAL INVOICE & GST PAYMENT
      ========================================================================= */}
      {showInvoiceModal && activeCreatedOrder && (
        <ThermalInvoiceModal
          order={activeCreatedOrder}
          isOpen={showInvoiceModal}
          onClose={() => {
            setShowInvoiceModal(false);
            setPosMode('tables');
            setActiveRunningOrder(null);
            setSelectedModalTable(null);
            syncWithSupabase();
          }}
        />
      )}

      {/* =========================================================================
          MODAL 6: KOT TICKET GENERATED (CUSTOM POPUP MODAL)
      ========================================================================= */}
      <KotTicketModal
        order={kotModalOrder}
        isOpen={!!kotModalOrder}
        onClose={() => {
          setKotModalOrder(null);
          setPosMode('tables');
          setActiveRunningOrder(null);
          setSelectedModalTable(null);
          syncWithSupabase();
        }}
        onSettleNow={(order) => {
          setKotModalOrder(null);
          setActiveCreatedOrder(order);
          setShowInvoiceModal(true);
        }}
      />
    </div>
  );
}

