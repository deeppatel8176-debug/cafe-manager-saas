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
  const { settings } = useCafeStore();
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
    second: '2-digit',
  });

  const orderDate = new Date(order.created_at).toLocaleDateString('en-IN');
  const tableLabel = order.table?.table_number || (order.order_type === 'dine_in' ? 'Table Walk-in' : order.order_type.toUpperCase());
  const sectionLabel = order.table?.section_name || 'Dine-In';
  const totalItemsCount = (order.items || []).reduce((s: number, i: OrderItem) => s + (i.quantity || 1), 0);

  // Helper function to launch browser thermal print
  const launchThermalPrint = (title: string, htmlBody: string, rollWidthMm: number) => {
    const printWindow = window.open('', '_blank', 'width=420,height=650');
    if (!printWindow) {
      window.print();
      return;
    }
    const mmBody = rollWidthMm === 58 ? '54mm' : '76mm';
    const paperSize = rollWidthMm === 58 ? '58mm' : '80mm';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <style>
            @page {
              size: ${paperSize} auto;
              margin: 0;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              width: ${mmBody};
              margin: 2mm auto;
              padding: 2mm;
              font-size: 13px;
              color: #000;
              line-height: 1.3;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .divider { border-top: 1px dashed #000; margin: 6px 0; }
            .double-divider { border-top: 2px dashed #000; margin: 6px 0; }
            .row { display: flex; justify-content: space-between; }
            .table-head { font-weight: bold; border-bottom: 1px dashed #000; padding-bottom: 3px; }
            .item-row { padding: 4px 0; }
            .notes { font-size: 11px; font-weight: bold; margin-left: 6px; margin-top: 2px; }
            .kot-badge {
              font-size: 22px;
              font-weight: 900;
              border: 2px solid #000;
              padding: 4px 10px;
              display: inline-block;
              margin: 4px 0;
            }
            .table-badge {
              font-size: 16px;
              font-weight: 900;
              margin: 4px 0;
            }
          </style>
        </head>
        <body>
          ${htmlBody}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // 1. Generate Kitchen Copy HTML (Printer 2 - Kitchen Station)
  const getKitchenHtml = () => `
    <div class="center bold" style="font-size: 16px;">*** KITCHEN ORDER TICKET ***</div>
    <div class="center bold" style="font-size: 11px;">[ KITCHEN STATION / રસોડું ]</div>
    <div class="divider"></div>

    <div class="center">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <div class="center table-badge">
      TABLE: ${tableLabel} ${sectionLabel ? `(${sectionLabel})` : ''}
    </div>

    <div class="row">
      <span>Order Ref: <b>#${order.order_number}</b></span>
      <span>${orderTime}</span>
    </div>
    <div class="row">
      <span>Type: <b>${order.order_type.toUpperCase()}</b></span>
      <span>Date: <b>${orderDate}</b></span>
    </div>
    <div class="row">
      <span>Station: <b>${kitchenName}</b></span>
      <span>Server: <b>POS</b></span>
    </div>

    <div class="double-divider"></div>

    <div class="row table-head">
      <span style="width: 75%;">ITEM NAME & PREP</span>
      <span style="width: 25%; text-align: right;">QTY</span>
    </div>

    ${(order.items || [])
      .map(
        (it: OrderItem) => `
        <div class="item-row">
          <div class="row">
            <span style="width: 75%; font-weight: 900; font-size: 14px;">
              ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
            </span>
            <span style="width: 25%; text-align: right; font-weight: 900; font-size: 16px;">
              x${it.quantity}
            </span>
          </div>
          ${it.special_instructions ? `<div class="notes">*** NOTE: ${it.special_instructions} ***</div>` : ''}
        </div>
      `
      )
      .join('')}

    <div class="divider"></div>

    ${
      order.notes
        ? `<div style="margin: 4px 0; font-size: 12px; font-weight: bold; background: #eee; padding: 3px;">
             SPECIAL TABLE NOTES: ${order.notes}
           </div>`
        : ''
    }

    <div class="row bold" style="font-size: 13px;">
      <span>TOTAL FOOD ITEMS:</span>
      <span>${totalItemsCount}</span>
    </div>

    <div class="double-divider"></div>
    <div class="center bold" style="font-size: 11px; margin-top: 6px;">
      --- DISPATCH TO KITCHEN LINE ---
    </div>
  `;

  // 2. Generate Cashier Duplicate Copy HTML (Printer 1 - Cashier Counter)
  const getCashierHtml = () => `
    <div class="center bold" style="font-size: 14px;">${settings.cafe_name || 'PIE CAFE'}</div>
    <div class="center bold" style="font-size: 11px;">*** COUNTER / CASHIER AUDIT COPY ***</div>
    <div class="center" style="font-size: 10px;">[ STATION: CASHIER PRINTER ]</div>
    <div class="divider"></div>

    <div class="row">
      <span>KOT Ticket: <b>${order.kot_number || 'KOT'}</b></span>
      <span>Ref: <b>#${order.order_number}</b></span>
    </div>
    <div class="row">
      <span>Table: <b>${tableLabel}</b></span>
      <span>Type: <b>${order.order_type.toUpperCase()}</b></span>
    </div>
    <div class="row">
      <span>Guest: <b>${order.customer?.name || 'Walk-in Guest'}</b></span>
      <span>${orderTime}</span>
    </div>

    <div class="double-divider"></div>

    <div class="row table-head" style="font-size: 11px;">
      <span style="width: 50%;">ITEM</span>
      <span style="width: 15%; text-align: center;">QTY</span>
      <span style="width: 15%; text-align: right;">RATE</span>
      <span style="width: 20%; text-align: right;">AMOUNT</span>
    </div>

    ${(order.items || [])
      .map(
        (it: OrderItem) => `
        <div class="item-row" style="font-size: 11px;">
          <div class="row">
            <span style="width: 50%; font-weight: bold;">
              ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
            </span>
            <span style="width: 15%; text-align: center; font-weight: bold;">x${it.quantity}</span>
            <span style="width: 15%; text-align: right;">₹${it.unit_price?.toFixed(0) || '0'}</span>
            <span style="width: 20%; text-align: right; font-weight: bold;">₹${it.subtotal?.toFixed(0) || '0'}</span>
          </div>
          ${it.special_instructions ? `<div class="notes" style="font-size: 10px;">Note: ${it.special_instructions}</div>` : ''}
        </div>
      `
      )
      .join('')}

    <div class="divider"></div>

    <div class="row" style="font-size: 11px;">
      <span>Subtotal:</span>
      <span>${formatCurrency(order.subtotal || 0)}</span>
    </div>
    ${
      order.tax_amount
        ? `<div class="row" style="font-size: 11px;">
             <span>Taxes (GST):</span>
             <span>${formatCurrency(order.tax_amount)}</span>
           </div>`
        : ''
    }
    <div class="row bold" style="font-size: 13px; margin-top: 4px; border-top: 1px dashed #000; padding-top: 3px;">
      <span>ESTIMATED TOTAL:</span>
      <span>${formatCurrency(order.total_amount)}</span>
    </div>

    <div class="double-divider"></div>
    <div class="center" style="font-size: 10px;">
      * Hold this counter slip to tally final settlement *
    </div>
  `;

  // Print Handlers
  const handlePrintKitchenKot = () => {
    launchThermalPrint(
      `Kitchen KOT - ${order.kot_number}`,
      getKitchenHtml(),
      kitchenWidth
    );
  };

  const handlePrintCashierKot = () => {
    launchThermalPrint(
      `Cashier KOT - ${order.kot_number}`,
      getCashierHtml(),
      cashierWidth
    );
  };

  const handlePrintBothKot = () => {
    const combinedHtml = `
      ${getKitchenHtml()}
      <div style="margin: 16px 0; border-top: 2px dashed #000; text-align: center; font-weight: bold; font-size: 11px; padding: 6px 0;">
        ========================================<br/>
        ✂️ CUT HERE / કાઉન્ટર કોપી (CASHIER SLIP)<br/>
        ========================================
      </div>
      ${getCashierHtml()}
    `;
    launchThermalPrint(
      `Dual KOT - ${order.kot_number}`,
      combinedHtml,
      Math.max(kitchenWidth, cashierWidth)
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-zinc-200 max-w-xl w-full overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150 select-none"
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
                <span className="flex items-center gap-1 text-[11px] text-amber-100 font-medium">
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
        <div className="bg-amber-50/90 border-b border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-950 bg-amber-200/80 px-2 py-0.5 rounded border border-amber-300">
              {tableLabel}
            </span>
            <span className="text-zinc-500 font-mono">#{order.order_number}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-zinc-600">
              🍳 Kitchen: <b>{kitchenName}</b> ({kitchenWidth}mm)
            </span>
            <span className="text-zinc-300">|</span>
            <span className="text-zinc-600">
              🧾 Cashier: <b>{cashierName}</b> ({cashierWidth}mm)
            </span>
          </div>
        </div>

        {/* =========================================================================
            PREVIEW TAB SWITCHER (Kitchen Copy vs Cashier Copy)
        ========================================================================= */}
        <div className="bg-zinc-100 p-1.5 flex gap-1.5 border-b border-zinc-200">
          <button
            onClick={() => setActivePreviewTab('kitchen')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activePreviewTab === 'kitchen'
                ? 'bg-white text-orange-950 shadow-xs border border-zinc-200'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 text-orange-600" />
            <span>Kitchen Copy (રસોડું)</span>
          </button>

          <button
            onClick={() => setActivePreviewTab('cashier')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activePreviewTab === 'cashier'
                ? 'bg-white text-amber-950 shadow-xs border border-zinc-200'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-amber-700" />
            <span>Cashier Copy (કાઉન્ટર)</span>
          </button>
        </div>

        {/* =========================================================================
            TICKET PREVIEW BODY
        ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FDFBF7]">
          {activePreviewTab === 'kitchen' ? (
            /* Kitchen Preview */
            <div className="bg-white rounded-xl p-4 border-2 border-orange-200 shadow-sm space-y-3">
              <div className="text-center pb-2 border-b border-dashed border-zinc-200">
                <span className="px-3 py-1 rounded-lg bg-orange-100 text-orange-900 font-black text-sm border border-orange-300 inline-block">
                  🍳 KITCHEN TICKET: {order.kot_number}
                </span>
                <p className="text-xs font-bold text-zinc-800 mt-1.5">
                  Table: <span className="text-orange-900">{tableLabel}</span> ({sectionLabel}) • {orderTime}
                </p>
              </div>

              {/* Items List for Chefs */}
              <div className="divide-y divide-zinc-100 space-y-2">
                {(order.items || []).map((item: OrderItem, idx: number) => (
                  <div key={idx} className="pt-2 first:pt-0 flex items-start justify-between">
                    <div>
                      <p className="font-black text-sm text-zinc-900 leading-snug">
                        {item.item_name}
                        {item.variant_name && (
                          <span className="text-xs text-orange-700 ml-1.5 font-semibold">
                            ({item.variant_name})
                          </span>
                        )}
                      </p>
                      {item.special_instructions && (
                        <p className="text-xs text-amber-700 font-bold mt-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block">
                          ⚡ Note: {item.special_instructions}
                        </p>
                      )}
                    </div>
                    <span className="font-mono font-black text-base text-zinc-900 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-lg">
                      x{item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {order.notes && (
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900 font-semibold">
                  📌 Table Instructions: {order.notes}
                </div>
              )}

              <div className="pt-2 border-t border-dashed border-zinc-200 flex justify-between text-xs text-zinc-500 font-bold">
                <span>Total Food Items: {totalItemsCount}</span>
                <span>Printer: {kitchenName} ({kitchenWidth}mm)</span>
              </div>
            </div>
          ) : (
            /* Cashier Preview */
            <div className="bg-white rounded-xl p-4 border-2 border-amber-200 shadow-sm space-y-3">
              <div className="text-center pb-2 border-b border-dashed border-zinc-200">
                <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-950 font-black text-sm border border-amber-300 inline-block">
                  🧾 CASHIER AUDIT COPY: {order.kot_number}
                </span>
                <p className="text-xs font-bold text-zinc-800 mt-1.5">
                  #{order.order_number} • Table: {tableLabel} • {orderTime}
                </p>
              </div>

              {/* Items List with Rates for Cashier */}
              <div className="divide-y divide-zinc-100 text-xs">
                {(order.items || []).map((item: OrderItem, idx: number) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-zinc-900">
                        {item.quantity}x {item.item_name}
                      </span>
                      {item.variant_name && (
                        <span className="text-[11px] text-zinc-500 ml-1">({item.variant_name})</span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-zinc-800">
                      ₹{item.subtotal?.toFixed(2) || (item.unit_price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-zinc-200 space-y-1 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal:</span>
                  <span className="font-mono">{formatCurrency(order.subtotal || 0)}</span>
                </div>
                {order.tax_amount ? (
                  <div className="flex justify-between text-zinc-600">
                    <span>GST:</span>
                    <span className="font-mono">{formatCurrency(order.tax_amount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between font-black text-sm text-amber-950 pt-1 border-t border-zinc-100">
                  <span>Estimated Total:</span>
                  <span className="font-mono">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-zinc-200 text-center text-[11px] text-zinc-500">
                Printer: {cashierName} ({cashierWidth}mm)
              </div>
            </div>
          )}
        </div>

        {/* =========================================================================
            FOOTER ACTIONS - 3 CLEAR DUAL PRINT OPTIONS
        ========================================================================= */}
        <div className="bg-zinc-50 border-t border-zinc-200 p-3 sm:p-4 space-y-2.5">
          {/* Print Buttons Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* 1. Print Kitchen KOT */}
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintKitchenKot}
              className="border-orange-300 text-orange-950 hover:bg-orange-50 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              title="Prints directly formatted for the Kitchen Chef Printer"
            >
              <ChefHat className="w-3.5 h-3.5 text-orange-600" />
              <span>Print Kitchen KOT</span>
            </Button>

            {/* 2. Print Cashier KOT */}
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintCashierKot}
              className="border-amber-300 text-amber-900 hover:bg-amber-50 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              title="Prints counter duplicate copy for cashier record"
            >
              <Receipt className="w-3.5 h-3.5 text-amber-700" />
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
          <div className="flex items-center justify-between pt-1 border-t border-zinc-200/60">
            {onSettleNow ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onSettleNow(order);
                }}
                className="border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-semibold flex items-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5 text-amber-600" />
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
