'use client';

import React, { useState, useEffect } from 'react';
import { Order, OrderItem } from '@/types';
import {
  ChefHat,
  Printer,
  X,
  CheckCircle2,
  ArrowRight,
  Utensils,
  Receipt,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCafeStore } from '@/lib/store/cafe-store';
import { formatCurrency } from '@/lib/utils';
import {
  printThermalDocument,
  generateKitchenKotHtml,
  generateCashierKotHtml,
  isBeverageItem,
  isKitchenFoodItem,
} from '@/lib/thermal-printer';

interface KotTicketModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSettleNow?: (order: Order) => void;
}

export function KotTicketModal({
  order,
  isOpen,
  onClose,
  onSettleNow,
}: KotTicketModalProps) {
  const { settings, menuItems, categories } = useCafeStore();
  const [activePreviewTab, setActivePreviewTab] = useState<'kitchen' | 'cashier'>('kitchen');

  const kitchenWidth = settings.kitchen_printer_paper_width || 80;
  const cashierWidth = settings.cashier_printer_paper_width || settings.thermal_printer_paper_width || 80;
  const kitchenName = settings.kitchen_printer_name || 'Kitchen KOT Printer';
  const cashierName = settings.cashier_printer_name || 'Cashier Thermal Printer';

  // Auto-print support if enabled in settings
  useEffect(() => {
    if (isOpen && order && settings.auto_print_kot) {
      handlePrintBothKot();
    }
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const orderDate = new Date(order.created_at).toLocaleDateString('en-IN');
  const tableLabel = order.table?.table_number || (order.order_type === 'dine_in' ? 'Table Walk-in' : order.order_type.toUpperCase());
  const sectionLabel = order.table?.section_name || 'Dine-In';

  const kitchenItems = (order.items || []).filter((it) => isKitchenFoodItem(it, menuItems, categories));
  const beverageItems = (order.items || []).filter((it) => isBeverageItem(it, menuItems, categories));

  // Thermal Print Handlers using dedicated thermal-printer utility (no popup blockers, 0mm margin)
  const handlePrintKitchenKot = () => {
    const html = generateKitchenKotHtml({ order, settings, menuItems, categories });
    printThermalDocument({
      html,
      title: `Kitchen KOT - ${order.kot_number}`,
      rollWidthMm: kitchenWidth,
    });
  };

  const handlePrintCashierKot = () => {
    const html = generateCashierKotHtml({ order, settings, menuItems, categories });
    printThermalDocument({
      html,
      title: `Cashier KOT - ${order.kot_number}`,
      rollWidthMm: cashierWidth,
    });
  };

  const handlePrintBothKot = () => {
    const kitchenHtml = generateKitchenKotHtml({ order, settings, menuItems, categories });
    const cashierHtml = generateCashierKotHtml({ order, settings, menuItems, categories });
    const combinedHtml = `
      ${kitchenHtml}
      <div style="margin: 16px 0; border-top: 2px dashed #000; text-align: center; font-weight: 900; font-size: 11px; padding: 6px 0;">
        ========================================<br/>
        ✂️ CUT HERE / કાઉન્ટર કોપી (CASHIER SLIP)<br/>
        ========================================
      </div>
      ${cashierHtml}
    `;
    printThermalDocument({
      html: combinedHtml,
      title: `Dual KOT - ${order.kot_number}`,
      rollWidthMm: Math.max(kitchenWidth, cashierWidth),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-[#E3E7DF] max-w-xl w-full overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150 select-none"
        role="dialog"
        aria-modal="true"
      >
        {/* =========================================================================
            TOP HEADER WITH DUAL PRINTER STATUS
        ========================================================================= */}
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-[#7A242B] text-white px-5 py-4 relative shadow-md">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/25 shadow-inner">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full">
                  Dual Printer Station
                </span>
                <span className="flex items-center gap-1 text-[11px] text-[#ECFCCB] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> Dispatched
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight mt-0.5">
                KOT Ticket Generated ({order.kot_number})
              </h3>
            </div>
          </div>
        </div>

        {/* =========================================================================
            PRINTER ROUTING INFO STRIP
        ========================================================================= */}
        <div className="bg-[#F7F8F5]/90 border-b border-[#E3E7DF] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#1A2E05] bg-[#D9F99D] px-2 py-0.5 rounded border border-[#D9F99D]">
              {tableLabel}
            </span>
            <span className="text-[#656D5E] font-mono">#{order.order_number}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-[#656D5E]">
              🍳 Kitchen: <b>{kitchenName}</b> ({kitchenWidth}mm)
            </span>
            <span className="text-zinc-300">|</span>
            <span className="text-[#656D5E]">
              🧾 Cashier: <b>{cashierName}</b> ({cashierWidth}mm)
            </span>
          </div>
        </div>

        {/* =========================================================================
            PREVIEW TAB SWITCHER (Kitchen Copy vs Cashier Copy)
        ========================================================================= */}
        <div className="bg-zinc-100 p-1.5 flex gap-1.5 border-b border-[#E3E7DF]">
          <button
            onClick={() => setActivePreviewTab('kitchen')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activePreviewTab === 'kitchen'
                ? 'bg-white text-orange-950 shadow-xs border border-[#E3E7DF]'
                : 'text-[#656D5E] hover:text-[#1A2E05]'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 text-[#3F6212]" />
            <span>Kitchen Copy (રસોડું)</span>
          </button>

          <button
            onClick={() => setActivePreviewTab('cashier')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activePreviewTab === 'cashier'
                ? 'bg-white text-[#1A2E05] shadow-xs border border-[#E3E7DF]'
                : 'text-[#656D5E] hover:text-[#1A2E05]'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-[#3F6212]" />
            <span>Cashier Copy (કાઉન્ટર)</span>
          </button>
        </div>

        {/* =========================================================================
            TICKET PREVIEW BODY
        ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7F8F5]">
          {activePreviewTab === 'kitchen' ? (
            /* Kitchen Preview - Food items only (Sandwiches, etc.) */
            <div className="bg-white rounded-xl p-4 border-2 border-[#E3E7DF] shadow-sm space-y-3 font-mono">
              <div className="text-center pb-2 border-b-2 border-black">
                <span className="px-4 py-1 border-2 border-black font-black text-xl inline-block">
                  {order.kot_number}
                </span>
                <p className="text-base font-black text-[#1A2E05] mt-1">
                  TABLE: {tableLabel} {sectionLabel ? `(${sectionLabel})` : ''}
                </p>
                <p className="text-xs text-[#656D5E] font-bold">{orderTime}</p>
              </div>

              {/* Items List for Kitchen Chefs */}
              {kitchenItems.length === 0 ? (
                <div className="py-8 text-center space-y-1">
                  <p className="text-base font-black text-[#3F6212]">☕ ALL BEVERAGE ORDER</p>
                  <p className="text-xs text-[#656D5E] font-sans">
                    Coffee, Brews & Mocktails are prepared at the Cashier Bar.
                  </p>
                  <p className="text-[11px] text-zinc-400 font-sans">
                    No kitchen cooking required for this order.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-dashed divide-zinc-300 space-y-2">
                  <div className="text-[11px] font-black uppercase text-[#1A2E05] bg-[#F7F8F5] px-2 py-0.5 rounded border border-[#E3E7DF]">
                    🥪 Kitchen Items to Make:
                  </div>
                  {kitchenItems.map((item: OrderItem, idx: number) => (
                    <div key={idx} className="pt-2 first:pt-0 flex items-start justify-between">
                      <div>
                        <p className="font-black text-sm text-[#1A2E05] leading-snug">
                          {item.item_name}
                          {item.variant_name && (
                            <span className="text-xs text-[#3F6212] ml-1.5 font-semibold">
                              ({item.variant_name})
                            </span>
                          )}
                        </p>
                        {item.special_instructions && (
                          <p className="text-xs text-[#3F6212] font-bold mt-1 bg-[#F7F8F5] px-2 py-0.5 rounded border border-[#E3E7DF] inline-block font-sans">
                            ⚡ Note: {item.special_instructions}
                          </p>
                        )}
                      </div>
                      <span className="font-mono font-black text-base text-[#1A2E05] bg-[#F7F8F5] border border-[#E3E7DF] px-2.5 py-0.5 rounded-lg">
                        x{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {order.notes && (
                <div className="p-2 bg-[#F7F8F5] rounded-lg border border-[#E3E7DF] text-xs text-[#1A2E05] font-semibold font-sans">
                  📌 Special Table Note: {order.notes}
                </div>
              )}

              <div className="pt-2 border-t-2 border-black flex justify-between text-xs text-[#656D5E] font-bold">
                <span>Kitchen Items: {kitchenItems.length}</span>
                <span>Printer: {kitchenName}</span>
              </div>
            </div>
          ) : (
            /* Cashier Preview - Complete Order with Brews & Food */
            <div className="bg-white rounded-xl p-4 border-2 border-[#E3E7DF] shadow-sm space-y-3 font-mono">
              <div className="text-center pb-2 border-b-2 border-black">
                <span className="px-4 py-1 border-2 border-black font-black text-xl inline-block">
                  {order.kot_number}
                </span>
                <p className="text-base font-black text-[#1A2E05] mt-1">
                  TABLE: {tableLabel} {sectionLabel ? `(${sectionLabel})` : ''}
                </p>
                <p className="text-xs text-[#656D5E] font-bold">
                  Time: {orderTime} • Order #{order.order_number}
                </p>
              </div>

              {/* Section 1: Brews, Coffee & Mocktails for Cashier Counter Bar */}
              {beverageItems.length > 0 && (
                <div className="space-y-1.5">
                  <div className="bg-[#ECFCCB] text-[#1A2E05] font-black text-xs px-2 py-1 rounded border border-[#D9F99D]">
                    ☕ BARISTA / CASHIER BAR (BREWS & MOCKTAILS)
                  </div>
                  <div className="divide-y divide-zinc-200 text-xs">
                    {beverageItems.map((item: OrderItem, idx: number) => (
                      <div key={idx} className="py-1.5 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-[#1A2E05]">
                            {item.item_name}
                          </span>
                          {item.variant_name && (
                            <span className="text-[11px] text-[#656D5E] ml-1">({item.variant_name})</span>
                          )}
                          {item.special_instructions && (
                            <span className="text-[10px] text-[#3F6212] block font-sans">
                              * {item.special_instructions}
                            </span>
                          )}
                        </div>
                        <span className="font-black text-sm text-[#1A2E05]">
                          x{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 2: Kitchen Food Items */}
              {kitchenItems.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="bg-orange-100 text-orange-950 font-black text-xs px-2 py-1 rounded border border-[#D9F99D]">
                    🥪 KITCHEN FOOD (SANDWICHES & FOOD PREP)
                  </div>
                  <div className="divide-y divide-zinc-200 text-xs">
                    {kitchenItems.map((item: OrderItem, idx: number) => (
                      <div key={idx} className="py-1.5 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-[#1A2E05]">
                            {item.item_name}
                          </span>
                          {item.variant_name && (
                            <span className="text-[11px] text-[#656D5E] ml-1">({item.variant_name})</span>
                          )}
                          {item.special_instructions && (
                            <span className="text-[10px] text-[#3F6212] block font-sans">
                              * {item.special_instructions}
                            </span>
                          )}
                        </div>
                        <span className="font-black text-sm text-[#1A2E05]">
                          x{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t-2 border-black space-y-1 text-xs">
                <div className="flex justify-between text-[#656D5E]">
                  <span>Subtotal:</span>
                  <span className="font-mono">{formatCurrency(order.subtotal || 0)}</span>
                </div>
                {order.tax_amount ? (
                  <div className="flex justify-between text-[#656D5E]">
                    <span>GST:</span>
                    <span className="font-mono">{formatCurrency(order.tax_amount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between font-black text-sm text-[#1A2E05] pt-1 border-t border-[#E3E7DF]">
                  <span>Estimated Total:</span>
                  <span className="font-mono">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-[#E3E7DF] text-center text-[10px] text-[#656D5E] font-sans">
                Station: {cashierName} (Complete Order Ticket)
              </div>
            </div>
          )}
        </div>

        {/* =========================================================================
            FOOTER ACTIONS - 3 CLEAR DUAL PRINT OPTIONS
        ========================================================================= */}
        <div className="bg-[#F7F8F5] border-t border-[#E3E7DF] p-3 sm:p-4 space-y-2.5">
          {/* Print Buttons Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* 1. Print Kitchen KOT */}
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintKitchenKot}
              className="border-[#D9F99D] text-orange-950 hover:bg-[#F7F8F5] font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              title="Prints directly formatted for the Kitchen Chef Printer"
            >
              <ChefHat className="w-3.5 h-3.5 text-[#3F6212]" />
              <span>Print Kitchen KOT</span>
            </Button>

            {/* 2. Print Cashier KOT */}
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintCashierKot}
              className="border-[#D9F99D] text-[#1A2E05] hover:bg-[#F7F8F5] font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              title="Prints counter duplicate copy for cashier record"
            >
              <Receipt className="w-3.5 h-3.5 text-[#3F6212]" />
              <span>Print Cashier KOT</span>
            </Button>

            {/* 3. Print Both (1-Click Dual Slip) */}
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrintBothKot}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
              title="Prints Kitchen Ticket + Cashier Ticket in one command"
            >
              <Printer className="w-3.5 h-3.5 text-white" />
              <span>Print Both Copies</span>
            </Button>
          </div>

          {/* Navigation / Next Actions */}
          <div className="flex items-center justify-between pt-1 border-t border-[#E3E7DF]/60">
            {onSettleNow ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onSettleNow(order);
                }}
                className="border-[#D9F99D] text-[#3F6212] hover:bg-[#F7F8F5] text-xs font-semibold flex items-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5 text-[#3F6212]" />
                <span>Settle & Bill Now</span>
              </Button>
            ) : <div />}

            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              className="text-xs font-bold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-100 flex items-center gap-1 px-4"
            >
              <span>Done & Next Order</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
