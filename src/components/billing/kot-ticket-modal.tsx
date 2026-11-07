'use client';

import React, { useRef } from 'react';
import { Order, OrderItem } from '@/types';
import { ChefHat, Printer, X, CheckCircle2, ArrowRight, Utensils, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !order) return null;

  const handlePrintKot = () => {
    if (!printAreaRef.current) return;
    const printContents = printAreaRef.current.innerHTML;
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>KOT - ${order.kot_number}</title>
          <style>
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 76mm;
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
            .notes { font-size: 11px; font-style: italic; margin-left: 14px; }
            .kot-badge {
              font-size: 20px;
              font-weight: 900;
              border: 2px solid #000;
              padding: 4px 8px;
              display: inline-block;
              margin: 4px 0;
            }
          </style>
        </head>
        <body>
          ${printContents}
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

  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-zinc-200 max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-500 text-white px-6 py-5 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/25 shadow-inner">
              <ChefHat className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full">
                  Kitchen Dispatch
                </span>
                <span className="flex items-center gap-1 text-[11px] text-amber-100">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> Sent to KDS
                </span>
              </div>
              <h3 className="text-xl font-bold tracking-tight mt-0.5">
                KOT Ticket Generated
              </h3>
            </div>
          </div>
        </div>

        {/* Ticket Highlights Strip */}
        <div className="bg-amber-50/80 border-b border-amber-200/80 px-6 py-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 font-medium">Ticket:</span>
            <span className="font-mono font-bold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded text-sm border border-amber-300">
              {order.kot_number}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <span className="text-zinc-500 font-medium mr-1.5">Ref:</span>
              <span className="font-mono font-semibold text-zinc-900">
                #{order.order_number}
              </span>
            </div>
            <div className="h-3 w-px bg-amber-300" />
            <div>
              <span className="text-zinc-500 font-medium mr-1.5">Type:</span>
              <span className="font-semibold text-zinc-800 capitalize bg-white px-2 py-0.5 rounded border border-amber-200 shadow-sm">
                {order.order_type === 'dine_in'
                  ? `🍽️ ${order.table?.table_number || 'Dine In'}`
                  : order.order_type === 'takeaway'
                  ? '🛍️ Takeaway'
                  : '🛵 Delivery'}
              </span>
            </div>
          </div>
        </div>

        {/* Items List (Thermal Ticket Preview) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200/80">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 uppercase tracking-wider pb-2 border-b border-zinc-200">
              <span>Items for Kitchen</span>
              <span>Qty</span>
            </div>

            <div className="divide-y divide-zinc-200/60 mt-1">
              {(order.items || []).map((item: OrderItem, idx: number) => (
                <div key={idx} className="py-2.5 flex items-start justify-between text-sm">
                  <div className="pr-2">
                    <p className="font-semibold text-zinc-800 leading-snug">
                      {item.item_name}
                      {item.variant_name && (
                        <span className="text-xs text-amber-700 ml-1.5 font-normal">
                          ({item.variant_name})
                        </span>
                      )}
                    </p>
                    {item.special_instructions && (
                      <p className="text-xs text-amber-600 font-medium mt-0.5 italic flex items-center gap-1">
                        <span>Note:</span> {item.special_instructions}
                      </p>
                    )}
                  </div>
                  <span className="font-mono font-bold text-zinc-900 bg-white border border-zinc-200 px-2.5 py-0.5 rounded-lg text-xs shadow-sm">
                    x{item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="mt-3 pt-2.5 border-t border-dashed border-zinc-200 text-xs text-zinc-600 bg-amber-50/50 -mx-1 px-3 py-1.5 rounded-lg">
                <span className="font-semibold text-amber-900">Table Note:</span> {order.notes}
              </div>
            )}
          </div>

          <div className="text-[11px] text-zinc-500 flex items-center justify-between px-1">
            <span>Dispatched at {orderTime}</span>
            <span>Total Items: {(order.items || []).reduce((s: number, i: OrderItem) => s + (i.quantity || 1), 0)}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-zinc-50 border-t border-zinc-200 px-6 py-4 flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintKot}
            className="border-zinc-300 text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
          >
            <Printer className="w-4 h-4 text-zinc-600" />
            Print KOT Slip
          </Button>

          <div className="flex items-center gap-2">
            {onSettleNow && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onSettleNow(order);
                }}
                className="border-amber-300 text-amber-800 hover:bg-amber-50 flex items-center gap-1.5"
              >
                <Receipt className="w-4 h-4 text-amber-600" />
                Settle & Bill
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={onClose}
              className="bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 font-semibold px-4"
            >
              <span>Next Order</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Hidden 80mm Print Template */}
        <div className="hidden">
          <div ref={printAreaRef}>
            <div className="center bold" style={{ fontSize: '15px' }}>
              *** KITCHEN ORDER TICKET ***
            </div>
            <div className="center bold">PETPOOJA CAFE ENGINE</div>
            <div className="divider"></div>

            <div className="center">
              <span className="kot-badge">{order.kot_number}</span>
            </div>

            <div className="row">
              <span>Order Ref: <b>#{order.order_number}</b></span>
              <span>{orderTime}</span>
            </div>
            <div className="row">
              <span>Type: <b>{order.order_type.toUpperCase()}</b></span>
              <span>Table: <b>{order.table?.table_number || 'N/A'}</b></span>
            </div>
            <div className="row">
              <span>Server: <b>POS Station</b></span>
              <span>Date: <b>{new Date().toLocaleDateString('en-IN')}</b></span>
            </div>

            <div className="double-divider"></div>

            <div className="row table-head">
              <span style={{ width: '75%' }}>ITEM NAME</span>
              <span style={{ width: '25%', textAlign: 'right' }}>QTY</span>
            </div>

            {(order.items || []).map((it: OrderItem, idx: number) => (
              <div key={idx} className="item-row">
                <div className="row">
                  <span style={{ width: '75%', fontWeight: 'bold' }}>
                    {it.item_name} {it.variant_name ? `(${it.variant_name})` : ''}
                  </span>
                  <span style={{ width: '25%', textAlign: 'right', fontWeight: 'bold', fontSize: '14px' }}>
                    x{it.quantity}
                  </span>
                </div>
                {it.special_instructions && (
                  <div className="notes">** {it.special_instructions}</div>
                )}
              </div>
            ))}

            <div className="divider"></div>

            {order.notes && (
              <div style={{ margin: '4px 0', fontSize: '11px' }}>
                <b>NOTES:</b> {order.notes}
              </div>
            )}

            <div className="row bold">
              <span>TOTAL ITEMS:</span>
              <span>{(order.items || []).reduce((s: number, i: OrderItem) => s + (i.quantity || 1), 0)}</span>
            </div>

            <div className="double-divider"></div>
            <div className="center" style={{ fontSize: '11px', marginTop: '6px' }}>
              --- Dispatch to Kitchen Line ---
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
