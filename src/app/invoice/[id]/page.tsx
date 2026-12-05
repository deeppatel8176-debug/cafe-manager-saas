'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, Printer, CheckCircle, Coffee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Order, CafeSettings } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { generateInvoicePdf } from '@/lib/pdf-generator';

export default function InvoicePublicPage() {
  const params = useParams();
  const idOrNumber = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [settings, setSettings] = useState<CafeSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    async function loadInvoice() {
      try {
        const [ordRes, setRes] = await Promise.all([
          fetch('/api/orders').then((r) => r.json()).catch(() => ({})),
          fetch('/api/settings').then((r) => r.json()).catch(() => ({})),
        ]);

        if (ordRes.orders) {
          const match = ordRes.orders.find(
            (o: Order) =>
              o.id === idOrNumber ||
              o.order_number?.toLowerCase() === idOrNumber?.toLowerCase()
          );
          if (match) setOrder(match);
        }

        if (setRes.settings) {
          setSettings(setRes.settings);
        }
      } catch (err) {
        console.error('Failed to load invoice:', err);
      } finally {
        setLoading(false);
      }
    }

    if (idOrNumber) {
      loadInvoice();
    }
  }, [idOrNumber]);

  const handleDownloadPdf = async () => {
    if (!order || !settings) return;
    setIsGeneratingPdf(true);
    try {
      const { pdf, filename } = await generateInvoicePdf({
        elementId: 'thermal-receipt-print-area',
        order,
        settings,
      });
      pdf.save(filename);
    } catch (err) {
      console.error('Error generating PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 p-4">
        <div className="flex items-center gap-2 text-[#656D5E] font-medium">
          <Coffee className="w-5 h-5 animate-spin text-[#3F6212]" />
          <span>Loading Tax Invoice...</span>
        </div>
      </div>
    );
  }

  if (!order || !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-sm">
          <h2 className="text-base font-bold text-zinc-800">Invoice Not Found</h2>
          <p className="text-xs text-[#656D5E] mt-1">
            Could not find an invoice matching &quot;{idOrNumber}&quot;.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 py-10 px-4 flex flex-col items-center">
      {/* Top Action Bar */}
      <div className="w-[85mm] max-w-full flex items-center justify-between gap-2 mb-4">
        <span className="text-xs font-bold text-[#656D5E] flex items-center gap-1.5">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          Verified GST Invoice
        </span>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="text-xs h-8 bg-white"
          >
            <Printer className="w-3.5 h-3.5 mr-1" />
            Print
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="text-xs h-8 font-bold shadow-sm"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            {isGeneratingPdf ? 'Generating...' : 'Download PDF'}
          </Button>
        </div>
      </div>

      {/* 80mm Thermal Receipt */}
      <div
        id="thermal-receipt-print-area"
        className="w-[85mm] max-w-full bg-white border border-zinc-300 shadow-lg rounded-xl p-5 font-mono text-[11px] leading-[1.45] text-black"
      >
        {/* Header / Cafe Info */}
        <div className="text-center pb-2 border-b border-black">
          {settings.logo_url && (
            <div className="flex justify-center mb-2">
              <img
                src={settings.logo_url}
                alt={settings.cafe_name}
                className="h-14 w-14 rounded-full object-cover border border-[#E3E7DF]"
                crossOrigin="anonymous"
              />
            </div>
          )}
          <h3 className="font-black text-sm uppercase tracking-wide">
            {settings.cafe_name}
          </h3>
          {settings.legal_entity_name && (
            <p className="text-[10px] text-[#656D5E]">{settings.legal_entity_name}</p>
          )}
          <p className="text-[10px]">{settings.address}</p>
          <p className="text-[10px]">Ph: {settings.phone}</p>
          {settings.gstin && (
            <p className="font-bold text-[10px] mt-1">GSTIN: {settings.gstin}</p>
          )}
          {settings.fssai_lic_no && (
            <p className="text-[9px]">FSSAI Lic: {settings.fssai_lic_no}</p>
          )}
        </div>

        {/* Bill Meta */}
        <div className="py-2 border-b border-black space-y-0.5 text-[10px]">
          <div className="flex justify-between">
            <span>INVOICE: <b>{order.order_number}</b></span>
            <span>{order.order_type.toUpperCase()}</span>
          </div>
          <div className="flex justify-between">
            <span>DATE: {formatDateTime(order.created_at)}</span>
          </div>
          {order.table && (
            <div className="flex justify-between font-bold">
              <span>TABLE: {order.table.table_number}</span>
              <span>{order.table.section_name}</span>
            </div>
          )}
          {order.customer && (
            <div className="text-[10px] font-bold">
              CUST: {order.customer.name} ({order.customer.phone})
            </div>
          )}
        </div>

        {/* Itemized Table */}
        <div className="py-2 border-b border-black">
          <div className="flex justify-between font-bold pb-1 text-[10px]">
            <span className="w-1/2">ITEM</span>
            <span className="w-12 text-center">QTY</span>
            <span className="w-16 text-right">AMT</span>
          </div>
          <div className="divide-y divide-dotted divide-zinc-300">
            {(order.items || []).map((item) => (
              <div key={item.id} className="py-1">
                <div className="flex justify-between items-start text-[10px]">
                  <span className="w-1/2 font-semibold break-words pr-1">
                    {item.item_name}
                    {item.variant_name ? ` (${item.variant_name})` : ''}
                  </span>
                  <span className="w-12 text-center">{item.quantity}</span>
                  <span className="w-16 text-right font-semibold">
                    ₹{Number(item.subtotal || 0).toFixed(2)}
                  </span>
                </div>
                {item.special_instructions && (
                  <p className="text-[9px] text-[#656D5E] pl-1">
                    * {item.special_instructions}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Calculations & GST Breakdown */}
        <div className="py-2 border-b border-black space-y-1 text-[10px]">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>₹{Number(order.subtotal || 0).toFixed(2)}</span>
          </div>
          {Number(order.discount_amount || 0) > 0 && (
            <div className="flex justify-between text-[#656D5E]">
              <span>Discount:</span>
              <span>-₹{Number(order.discount_amount || 0).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-[9px] text-zinc-700">
            <span>CGST ({settings.default_cgst_rate}%):</span>
            <span>₹{Number(order.cgst_amount || 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-[9px] text-zinc-700">
            <span>SGST ({settings.default_sgst_rate}%):</span>
            <span>₹{Number(order.sgst_amount || 0).toFixed(2)}</span>
          </div>
          {Number(order.round_off || 0) !== 0 && (
            <div className="flex justify-between text-[9px]">
              <span>Round Off:</span>
              <span>₹{Number(order.round_off || 0).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-black text-xs pt-1 border-t border-black">
            <span>NET TOTAL:</span>
            <span>₹{Number(order.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pt-3 space-y-1 text-[9px]">
          <p className="font-semibold">{settings.invoice_footer_message}</p>
          <p className="text-[8px] text-[#656D5E]">Official Computer Generated Tax Invoice</p>
        </div>
      </div>
    </div>
  );
}

