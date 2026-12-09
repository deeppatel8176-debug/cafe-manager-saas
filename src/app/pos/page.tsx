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
  Bell,
  CheckCircle2,
  Volume2,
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
import { printCategoryWiseKot } from '@/lib/thermal-printer';
import { PosTableView } from '@/components/pos/table-view';
import { TableMenuModal, ModalCartItem } from '@/components/pos/table-menu-modal';
import { BillSettlementDock } from '@/components/pos/bill-settlement-dock';
import { toast } from '@/lib/store/toast-store';

function playOrderAlertSound() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // High crisp bell chime (880Hz - A5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.45);

    // Confirmation harmonic tone (1174.66Hz - D6)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1174.66, now + 0.12);
    gain2.gain.setValueAtTime(0.35, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.75);
  } catch (e) {
    console.warn('Audio chime failed:', e);
  }
}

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
    updateOrderStatus,
  } = useCafeStore();
  const { currentProfile } = useAuthStore();
  const isWaiter = currentProfile?.role === 'waiter';
  const cart = usePosCartStore();

  // Currently active running order for the selected table (if occupied)
  const [activeRunningOrder, setActiveRunningOrder] = useState<Order | null>(null);

  // Table Menu Pop-up Modal State
  const [selectedModalTable, setSelectedModalTable] = useState<CafeTable | null>(null);
  const [showTableMenuModal, setShowTableMenuModal] = useState(false);

  // Modals
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [activeCreatedOrder, setActiveCreatedOrder] = useState<Order | null>(null);
  const [showMobileBillsDrawer, setShowMobileBillsDrawer] = useState(false);

  // Order Approval State & Realtime Notification Sound
  const [reviewingPendingOrder, setReviewingPendingOrder] = useState<Order | null>(null);
  const notifiedOrderIds = React.useRef<Set<string>>(new Set());

  // Pending orders awaiting cashier approval
  const pendingApprovalOrders = useMemo(() => {
    return orders.filter(
      (o) => o.order_status === 'pending' && o.payment_status === 'unpaid'
    );
  }, [orders]);

  // Real-time Order Polling: fetch orders from Supabase every 3.5 seconds & play notification sound when customer orders
  useEffect(() => {
    let isMounted = true;
    const pollOrders = async () => {
      try {
        const res = await fetch('/api/orders');
        if (!res.ok) return;
        const data = await res.json();
        if (isMounted && data.orders && Array.isArray(data.orders)) {
          const incomingOrders: Order[] = data.orders;
          const pending = incomingOrders.filter(
            (o) => o.order_status === 'pending' && o.payment_status === 'unpaid'
          );

          if (pending.length > 0) {
            const hasNew = pending.some((po) => !notifiedOrderIds.current.has(po.id));
            if (hasNew) {
              playOrderAlertSound();
              pending.forEach((po) => notifiedOrderIds.current.add(po.id));
              setReviewingPendingOrder((prev) => prev || pending[0]);
              toast.info(
                'New Customer Order',
                `Table ${pending[0].table?.table_number || ''} placed an order! Please approve to print KOT.`
              );
            }
          }

          useCafeStore.setState({ orders: incomingOrders });
        }
      } catch (err) {
        // silent catch
      }
    };

    pollOrders();
    const intervalId = setInterval(pollOrders, 3500);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const handleApproveOrder = async (order: Order) => {
    updateOrderStatus(order.id, 'preparing');
    setReviewingPendingOrder(null);
    try {
      await printCategoryWiseKot({
        order,
        settings,
        menuItems,
        categories,
      });
    } catch (e) {
      console.warn('Direct category-wise KOT print error:', e);
    }
    toast.success('Order Approved & KOT Printed', `Table ${order.table?.table_number || ''} KOT dispatched category-wise to Kitchen & Bar!`);
  };

  const handleDeclineOrder = (order: Order) => {
    if (!confirm(`Are you sure you want to decline this order from Table ${order.table?.table_number || ''}?`)) return;
    updateOrderStatus(order.id, 'cancelled');
    setReviewingPendingOrder(null);
    toast.error('Order Declined', `Order from Table ${order.table?.table_number || ''} was rejected.`);
  };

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
      if (refreshed && refreshed.id !== activeRunningOrder.id) {
        setActiveRunningOrder(refreshed);
      } else if (!refreshed && activeRunningOrder) {
        setActiveRunningOrder(null);
      }
    }
  }, [orders, cart.selectedTable?.id, selectedModalTable?.id]);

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
    const gstRate = Number(settings.default_cgst_rate ?? 2.5) + Number(settings.default_sgst_rate ?? 2.5);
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
        const orderToPrint = {
          ...updated,
          items: newOrderItems,
        };
        try {
          printCategoryWiseKot({
            order: orderToPrint,
            settings,
            menuItems,
            categories,
          });
        } catch (e) {
          console.warn('Print KOT error:', e);
        }
        toast.success('KOT Dispatched & Printed', `KOT #${updated.kot_number} printed category-wise for Table ${updated.table?.table_number}!`);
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

      try {
        printCategoryWiseKot({
          order: newOrder,
          settings,
          menuItems,
          categories,
        });
      } catch (e) {
        console.warn('Print KOT error:', e);
      }
      toast.success('KOT Dispatched & Printed', `KOT #${newOrder.kot_number} printed category-wise for Table ${newOrder.table?.table_number}!`);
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
      const gstRate = Number(settings.default_cgst_rate ?? 2.5) + Number(settings.default_sgst_rate ?? 2.5);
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
      const gstRate = Number(settings.default_cgst_rate ?? 2.5) + Number(settings.default_sgst_rate ?? 2.5);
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
      {/* ===== REAL-TIME PENDING ORDER APPROVAL BANNER ===== */}
      {pendingApprovalOrders.length > 0 && (
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-4 py-2 flex items-center justify-between text-xs font-bold shadow-md z-30 shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-full bg-white/20 animate-bounce">
              <Bell className="w-4 h-4 text-white" />
            </span>
            <span>
              🔔 {pendingApprovalOrders.length} Customer Order Request{pendingApprovalOrders.length > 1 ? 's' : ''} Awaiting Cashier Approval!
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReviewingPendingOrder(pendingApprovalOrders[0])}
              className="bg-white text-[#1A2E05] hover:bg-[#F7F8F5] border-none font-black h-7 text-xs shadow-sm cursor-pointer"
            >
              Review &amp; Approve KOT ({pendingApprovalOrders[0].table ? `Table ${pendingApprovalOrders[0].table.table_number}` : 'Walk-In'}) →
            </Button>
          </div>
        </div>
      )}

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

        {/* Right: Bill Settlement & Active Orders Dock (hidden for waiter role) */}
        {!isWaiter && (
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
        )}
      </div>

      {/* Floating Bottom Bar for Mobile (< lg) when there are active bills */}
      {!isWaiter && pendingOrders.length > 0 && !showMobileBillsDrawer && (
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
          hideSettlement={isWaiter}
        />
      )}

      {/* ===== THERMAL INVOICE & GST PAYMENT MODAL ===== */}
      {!isWaiter && showInvoiceModal && activeCreatedOrder && (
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

      {/* ===== ORDER APPROVAL MODAL (Customer QR / Table Orders) ===== */}
      {reviewingPendingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#E3E7DF] animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">New Order Request for Approval</h3>
                  <p className="text-[11px] text-[#ECFCCB]">
                    {reviewingPendingOrder.table
                      ? `Table ${reviewingPendingOrder.table.table_number} (${reviewingPendingOrder.table.section_name})`
                      : reviewingPendingOrder.order_type.toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewingPendingOrder(null)}
                className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Customer info */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] text-xs">
                <div>
                  <span className="text-[#656D5E] block text-[10px] uppercase font-bold">Customer</span>
                  <span className="font-bold text-[#1A2E05]">
                    {reviewingPendingOrder.customer?.name || 'Guest'}
                  </span>
                </div>
                {reviewingPendingOrder.customer?.phone && (
                  <div className="text-right">
                    <span className="text-[#656D5E] block text-[10px] uppercase font-bold">Mobile</span>
                    <span className="font-mono font-bold text-zinc-800">
                      +91 {reviewingPendingOrder.customer.phone}
                    </span>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="border border-[#E3E7DF] rounded-xl overflow-hidden">
                <div className="bg-zinc-100/80 px-3 py-2 text-[11px] font-bold text-zinc-700 flex justify-between">
                  <span>ITEMS REQUESTED</span>
                  <span>QTY &bull; AMOUNT</span>
                </div>
                <div className="divide-y divide-zinc-100">
                  {reviewingPendingOrder.items.map((it) => (
                    <div key={it.id} className="p-3 text-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#1A2E05]">{it.item_name}</span>
                          {it.variant_name && (
                            <span className="text-[10px] text-[#656D5E]">({it.variant_name})</span>
                          )}
                          {it.special_instructions?.includes('[Add-on]') && (
                            <Badge variant="warning" className="text-[9px] px-1 py-0 font-bold">
                              Add-on
                            </Badge>
                          )}
                        </div>
                        {it.special_instructions && (
                          <p className="text-[11px] text-[#656D5E] mt-0.5 italic">
                            Note: {it.special_instructions.replace('[Add-on]', '').trim()}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-[#1A2E05]">x{it.quantity}</span>
                        <span className="text-[#656D5E] block text-[11px]">
                          {formatCurrency(it.subtotal)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#F7F8F5] p-3 border-t border-[#E3E7DF] flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-700">Total Order Value:</span>
                  <span className="text-sm font-black text-[#1A2E05]">
                    {formatCurrency(reviewingPendingOrder.total_amount)}
                  </span>
                </div>
              </div>

              {reviewingPendingOrder.notes && (
                <div className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF] text-xs text-[#1A2E05]">
                  <span className="font-bold block text-[10px] uppercase text-[#3F6212]">Special Instructions</span>
                  {reviewingPendingOrder.notes}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-[#F7F8F5] border-t border-[#E3E7DF] flex items-center justify-between gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeclineOrder(reviewingPendingOrder)}
                className="text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                Reject Order
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewingPendingOrder(null)}
                  className="text-xs text-[#656D5E]"
                >
                  Review Later
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleApproveOrder(reviewingPendingOrder)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  Approve &amp; Print KOT
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
