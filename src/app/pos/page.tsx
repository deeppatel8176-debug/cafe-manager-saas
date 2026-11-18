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
import { BillSettlementDock } from '@/components/pos/bill-settlement-dock';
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
    deleteTable,
    upsertCustomer,
    settings,
    syncWithSupabase,
  } = useCafeStore();
  const { currentProfile } = useAuthStore();
  const cart = usePosCartStore();

  // Currently active running order for the selected table (if occupied)
  const [activeRunningOrder, setActiveRunningOrder] = useState<Order | null>(null);

  // Table Menu Pop-up Modal State
  const [selectedModalTable, setSelectedModalTable] = useState<CafeTable | null>(null);
  const [showTableMenuModal, setShowTableMenuModal] = useState(false);

  // Modals
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [activeCreatedOrder, setActiveCreatedOrder] = useState<Order | null>(null);
  const [kotModalOrder, setKotModalOrder] = useState<Order | null>(null);
  const [showMobileBillsDrawer, setShowMobileBillsDrawer] = useState(false);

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
    setSelectedModalTable({
      id: `walkin-${Date.now()}`,
      table_number: 'Walk-In Counter',
      section_name: 'Counter',
      capacity: 1,
      status: 'available',
      sort_order: 999,
    });
    setActiveRunningOrder(null);
    setShowTableMenuModal(true);
  };

  const handleDelivery = () => {
    setSelectedModalTable({
      id: `delivery-${Date.now()}`,
      table_number: 'Delivery',
      section_name: 'Delivery',
      capacity: 1,
      status: 'available',
      sort_order: 999,
    });
    setActiveRunningOrder(null);
    setShowTableMenuModal(true);
  };

  const handlePickUp = () => {
    setSelectedModalTable({
      id: `takeaway-${Date.now()}`,
      table_number: 'Takeaway',
      section_name: 'Pick Up',
      capacity: 1,
      status: 'available',
      sort_order: 999,
    });
    setActiveRunningOrder(null);
    setShowTableMenuModal(true);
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
    if (table) {
      handleSelectTableFromView(table, ord);
    }
  };


  // Pending unsettled orders stats for mobile banner
  const pendingOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        o.payment_status === 'unpaid' &&
        o.order_status !== 'cancelled' &&
        o.order_status !== 'completed'
    );
  }, [orders]);

  const pendingOrdersTotal = useMemo(() => {
    return pendingOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
  }, [pendingOrders]);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden select-none relative">
      {/* ===== SPLIT LAYOUT: PETPOOJA TABLE VIEW + BILL SETTLEMENT DOCK ===== */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left: Petpooja Table View Floor Plan */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <PosTableView
            tables={tables}
            orders={orders}
            onSelectTable={handleSelectTableFromView}
            onQuickBill={handleQuickBill}
            onDelivery={handleDelivery}
            onPickUp={handlePickUp}
            onPrintBill={handlePrintTableBill}
            onAddTable={handleAddTableFromView}
            onDeleteTable={deleteTable}
            onSeedTables={handleSeedTablesFromView}
            onTransferOrder={handleTransferOrderFromView}
            onRefresh={syncWithSupabase}
          />
        </div>

        {/* Right: Bill Settlement & Active Orders Dock */}
        <BillSettlementDock
          orders={orders}
          tables={tables}
          onSettleOrder={handlePrintTableBill}
          onAddItemsToOrder={handleAddItemsToTable}
          onPrintOrder={handlePrintTableBill}
          onQuickBill={handleQuickBill}
          isOpenOnMobile={showMobileBillsDrawer}
          onCloseMobile={() => setShowMobileBillsDrawer(false)}
        />
      </div>

      {/* Floating Bottom Bar for Mobile (< lg) when there are active bills */}
      {pendingOrders.length > 0 && !showMobileBillsDrawer && (
        <div className="lg:hidden fixed bottom-3 left-3 right-3 z-30 pointer-events-none">
          <button
            onClick={() => setShowMobileBillsDrawer(true)}
            className="pointer-events-auto w-full bg-gradient-to-r from-emerald-600 via-amber-600 to-[#7A242B] text-white p-3 rounded-xl shadow-2xl flex items-center justify-between border border-white/20 active:scale-98 transition-all"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-white/25 flex items-center justify-center font-bold text-xs font-mono">
                {pendingOrders.length}
              </span>
              <span className="text-xs font-bold">Active Bills to Settle</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black font-mono">
              <span>{formatCurrency(pendingOrdersTotal)}</span>
              <span className="bg-white/20 px-2 py-0.5 rounded-lg font-bold font-sans">Open Dock →</span>
            </div>
          </button>
        </div>
      )}

      {/* ===== TABLE MENU POP-UP MODAL ===== */}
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

      {/* ===== THERMAL INVOICE & GST PAYMENT MODAL ===== */}
      {showInvoiceModal && activeCreatedOrder && (
        <ThermalInvoiceModal
          order={activeCreatedOrder}
          isOpen={showInvoiceModal}
          onClose={() => {
            setShowInvoiceModal(false);
            setActiveRunningOrder(null);
            setSelectedModalTable(null);
            syncWithSupabase();
          }}
        />
      )}

      {/* ===== KOT TICKET MODAL ===== */}
      <KotTicketModal
        order={kotModalOrder}
        isOpen={!!kotModalOrder}
        onClose={() => {
          setKotModalOrder(null);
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
