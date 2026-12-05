'use client';

import React, { useState, useMemo } from 'react';
import {
  Receipt,
  CreditCard,
  Plus,
  Clock,
  Printer,
  ChevronRight,
  ChevronLeft,
  Search,
  CheckCircle2,
  Utensils,
  User,
  Bike,
  Package,
  Zap,
  X,
  Sparkles,
} from 'lucide-react';
import { Order, CafeTable } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface BillSettlementDockProps {
  orders: Order[];
  tables: CafeTable[];
  onSettleOrder: (order: Order) => void;
  onAddItemsToOrder: (order: Order) => void;
  onPrintOrder: (order: Order) => void;
  onQuickBill: () => void;
  isOpenOnMobile?: boolean;
  onCloseMobile?: () => void;
}

export function BillSettlementDock({
  orders,
  tables,
  onSettleOrder,
  onAddItemsToOrder,
  onPrintOrder,
  onQuickBill,
  isOpenOnMobile = false,
  onCloseMobile,
}: BillSettlementDockProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Active / unsettled orders
  const pendingOrders = useMemo(() => {
    return orders
      .filter(
        (o) =>
          o.payment_status === 'unpaid' &&
          o.order_status !== 'cancelled' &&
          o.order_status !== 'completed'
      )
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [orders]);

  // Total pending amount
  const totalPendingAmount = useMemo(() => {
    return pendingOrders.reduce((sum, ord) => sum + (ord.total_amount || 0), 0);
  }, [pendingOrders]);

  // Filtered orders by search
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return pendingOrders;
    const q = searchQuery.toLowerCase().trim();
    return pendingOrders.filter((ord) => {
      const tableMatch =
        ord.table?.table_number?.toLowerCase().includes(q) ||
        ord.table?.section_name?.toLowerCase().includes(q);
      const orderNumMatch = ord.order_number?.toLowerCase().includes(q);
      const custMatch =
        ord.customer?.name?.toLowerCase().includes(q) ||
        ord.customer?.phone?.includes(q);
      const typeMatch = ord.order_type?.toLowerCase().includes(q);
      return tableMatch || orderNumMatch || custMatch || typeMatch;
    });
  }, [pendingOrders, searchQuery]);

  // Helper for elapsed time
  const getElapsedString = (createdAt?: string): string => {
    if (!createdAt) return '0 Min';
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m ago`;
  };

  if (isCollapsed) {
    return (
      <div className="hidden lg:flex flex-col bg-white border-l border-[#E3E7DF] shadow-md w-14 shrink-0 items-center py-4 select-none transition-all">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 rounded-lg bg-[#ECFCCB] hover:bg-[#D9F99D] text-[#1A2E05] transition-colors shadow-2xs mb-4"
          title="Open Bill Settlement Dock"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div className="relative">
            <Receipt className="w-5 h-5 text-[#3F6212]" />
            {pendingOrders.length > 0 && (
              <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                {pendingOrders.length}
              </span>
            )}
          </div>
          <span
            className="text-xs font-bold text-[#656D5E] tracking-wider uppercase [writing-mode:vertical-rl] rotate-180"
          >
            Bill Settlement ({pendingOrders.length})
          </span>
          {pendingOrders.length > 0 && (
            <span className="font-mono text-[11px] font-bold text-[#1A2E05] [writing-mode:vertical-rl] rotate-180">
              {formatCurrency(totalPendingAmount)}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`
        w-full lg:w-96 flex-shrink-0 bg-white flex flex-col h-full border-l border-[#E3E7DF] shadow-lg select-none
        ${isOpenOnMobile ? 'fixed inset-y-0 right-0 z-50 max-w-full sm:max-w-md' : 'hidden lg:flex'}
      `}
    >
      {/* =========================================================================
          TOP HEADER
      ========================================================================= */}
      <div className="p-3.5 bg-gradient-to-r from-amber-500 via-amber-600 to-[#7A242B] text-white shrink-0 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-inner">
            <Receipt className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-black text-sm tracking-tight text-white">Bill Settlement</h3>
              <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-white font-mono text-[11px] font-bold">
                {pendingOrders.length} Active
              </span>
            </div>
            <p className="text-[11px] text-[#ECFCCB] font-medium">
              Running Tables & Direct Payments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Collapse on desktop */}
          <button
            onClick={() => setIsCollapsed(true)}
            className="hidden lg:flex p-1.5 rounded-md hover:bg-white/20 text-white transition-colors"
            title="Collapse dock"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Close on mobile */}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-md hover:bg-white/20 text-white transition-colors"
              title="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* =========================================================================
          FINANCIAL SUMMARY STRIP
      ========================================================================= */}
      <div className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] px-3.5 py-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-[#1A2E05] font-bold">
          <Sparkles className="w-3.5 h-3.5 text-[#3F6212]" />
          <span>Total Pending:</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-black text-[#1A2E05]">
            {formatCurrency(totalPendingAmount)}
          </span>
          <button
            onClick={onQuickBill}
            className="px-2 py-0.5 rounded bg-white hover:bg-[#ECFCCB] text-[#1A2E05] border border-[#D9F99D] font-bold text-[11px] shadow-2xs transition-colors flex items-center gap-1"
            title="Create quick walk-in or counter bill"
          >
            <Zap className="w-3 h-3 text-[#3F6212]" />
            + New Bill
          </button>
        </div>
      </div>

      {/* =========================================================================
          SEARCH BAR (If multiple orders)
      ========================================================================= */}
      {pendingOrders.length > 2 && (
        <div className="p-2 border-b border-[#E3E7DF] bg-[#F7F8F5]/70 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table, order #, guest..."
              className="w-full pl-8 pr-2 py-1 text-xs bg-white border border-[#E3E7DF] rounded-lg focus:border-[#3F6212] focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          SCROLLABLE ACTIVE BILLS CARDS
      ========================================================================= */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#F7F8F5]">
        {pendingOrders.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mb-3 shadow-2xs">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-sm text-zinc-800">All Bills Settled!</h4>
            <p className="text-xs text-[#656D5E] mt-1 max-w-[220px]">
              No active tables are waiting for payment right now. Click any table box on the left to start an order.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onQuickBill}
              className="mt-4 text-xs font-bold border-[#D9F99D] text-[#1A2E05] bg-[#F7F8F5] hover:bg-[#ECFCCB]"
            >
              <Zap className="w-3.5 h-3.5 mr-1 text-[#3F6212]" />
              Quick Walk-In Bill
            </Button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#656D5E]">
            No bills match "{searchQuery}"
          </div>
        ) : (
          filteredOrders.map((ord) => {
            const isDineIn = ord.order_type === 'dine_in';
            const tableLabel = ord.table
              ? `Table ${ord.table.table_number}`
              : ord.table_id
              ? `Table ${ord.table_id}`
              : ord.order_type === 'delivery'
              ? 'Delivery'
              : ord.order_type === 'takeaway'
              ? 'Takeaway'
              : 'Counter Bill';

            const sectionName = ord.table?.section_name || (isDineIn ? 'Dine-In' : '');
            const custName = ord.customer?.name || 'Walk-in Guest';
            const custPhone = ord.customer?.phone || '';
            const items = ord.items || [];
            const itemCount = items.reduce((s, i) => s + i.quantity, 0);

            return (
              <div
                key={ord.id}
                className="bg-white rounded-xl border-2 border-[#D9F99D]/90 hover:border-[#3F6212] shadow-sm transition-all overflow-hidden flex flex-col"
              >
                {/* Card Header */}
                <div className="bg-gradient-to-r from-amber-50 to-orange-50/70 p-2.5 border-b border-[#E3E7DF] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#3F6212] text-white font-black text-xs flex items-center justify-center shadow-2xs">
                      {isDineIn ? (
                        <Utensils className="w-3.5 h-3.5" />
                      ) : ord.order_type === 'delivery' ? (
                        <Bike className="w-3.5 h-3.5" />
                      ) : (
                        <Package className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-xs text-[#1A2E05]">{tableLabel}</span>
                        {sectionName && (
                          <span className="text-[10px] font-bold text-[#1A2E05] bg-[#D9F99D]/70 px-1.5 py-0.2 rounded">
                            {sectionName}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-[#656D5E] block">
                        {ord.order_number || ord.id.slice(0, 8)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-bold text-[#3F6212] bg-[#ECFCCB] px-1.5 py-0.5 rounded flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#3F6212]" />
                      {getElapsedString(ord.created_at)}
                    </span>
                  </div>
                </div>

                {/* Guest Info (if any) */}
                <div className="px-3 pt-2 pb-1 flex items-center justify-between text-[11px] text-[#656D5E] border-b border-zinc-50">
                  <span className="flex items-center gap-1 truncate max-w-[180px] font-medium text-zinc-700">
                    <User className="w-3 h-3 text-zinc-400" />
                    {custName}
                  </span>
                  {custPhone && <span className="font-mono text-[10px] text-zinc-400">{custPhone}</span>}
                </div>

                {/* Items Summary */}
                <div className="p-2.5 space-y-1.5 max-h-36 overflow-y-auto text-[11px] bg-[#F7F8F5]/50">
                  {items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span className="truncate max-w-[190px] text-zinc-800">
                        <span className="font-bold text-[#1A2E05]">{it.quantity}x</span> {it.item_name}
                      </span>
                      <span className="font-mono font-semibold text-zinc-700 shrink-0">
                        ₹{(it.subtotal || it.unit_price * it.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bill Amount & Settle Actions */}
                <div className="p-2.5 bg-white border-t border-[#E3E7DF] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-zinc-400 block font-medium">
                        Total Due ({itemCount} items)
                      </span>
                      <span className="font-mono font-black text-base text-[#1A2E05]">
                        {formatCurrency(ord.total_amount)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {ord.table && (
                        <button
                          onClick={() => onAddItemsToOrder(ord)}
                          className="px-2 py-1 rounded-md border border-zinc-300 hover:border-[#3F6212] bg-white hover:bg-[#F7F8F5] text-zinc-700 font-bold text-[11px] transition-colors flex items-center gap-1"
                          title="Add more items to this table"
                        >
                          <Plus className="w-3 h-3 text-[#3F6212]" />
                          <span>Add Items</span>
                        </button>
                      )}

                      <button
                        onClick={() => onPrintOrder(ord)}
                        className="p-1 rounded-md border border-zinc-300 hover:bg-zinc-100 text-[#656D5E] transition-colors"
                        title="Print Estimate / KOT"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Primary Settle & Bill Button */}
                  <button
                    onClick={() => onSettleOrder(ord)}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Settle Bill ({formatCurrency(ord.total_amount)})</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          BOTTOM DOCK BAR
      ========================================================================= */}
      {pendingOrders.length > 0 && (
        <div className="p-2.5 bg-[#F7F8F5] border-t border-[#E3E7DF] text-center text-[11px] text-[#656D5E] shrink-0">
          Click <span className="font-bold text-emerald-700">Settle Bill</span> to collect Cash, UPI QR code, or Card payment.
        </div>
      )}
    </div>
  );
}

