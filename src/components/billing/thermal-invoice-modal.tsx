'use client';

import React, { useState, useEffect } from 'react';
import {
  Printer,
  Share2,
  CheckCircle,
  X,
  CreditCard,
  IndianRupee,
  Smartphone,
  Split,
  MessageSquare,
  User,
  AlertCircle,
  Download,
  FileCheck,
  Gift,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Order, PaymentMethod } from '@/types';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { generateInvoicePdf } from '@/lib/pdf-generator';
import { toast } from '@/lib/store/toast-store';
import { printThermalDocument, generateBillThermalHtml } from '@/lib/thermal-printer';

interface ThermalInvoiceModalProps {
  order: Order;
  isOpen: boolean;
  onClose: () => void;
  onPaymentComplete?: (paymentMethod: PaymentMethod) => void;
}

export function ThermalInvoiceModal({
  order,
  isOpen,
  onClose,
  onPaymentComplete,
}: ThermalInvoiceModalProps) {
  const { settings, updatePaymentStatus, updateOrderStatus, upsertCustomer, customers } = useCafeStore();
  const { tenant } = useAuthStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('upi');
  const [cashTendered, setCashTendered] = useState<string>(String(order.total_amount));
  const [isSettled, setIsSettled] = useState(order.payment_status === 'paid');

  // Customer phone & name for WhatsApp delivery and receipt
  const [customerPhone, setCustomerPhone] = useState(order.customer?.phone || '');
  const [customerName, setCustomerName] = useState(order.customer?.name || 'Valued Guest');
  const [phoneError, setPhoneError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Loyalty points state (Pro plan only)
  const isProPlan = tenant?.plan === 'pro' || tenant?.plan === 'enterprise';
  const loyaltyEnabled = isProPlan && (settings.loyalty_enabled ?? true);
  const pointsPer100 = settings.loyalty_points_per_100 ?? 10;
  const redemptionValue = settings.loyalty_redemption_value ?? 0.5;
  const minRedemption = settings.loyalty_min_redemption ?? 50;
  const maxRedemptionPct = settings.loyalty_max_redemption_pct ?? 50;

  // Find existing customer by phone
  const existingCustomer = customerPhone
    ? customers.find((c) => c.phone.replace(/\D/g, '').endsWith(customerPhone.replace(/\D/g, '')))
    : order.customer
    ? customers.find((c) => c.id === order.customer?.id)
    : null;

  const availablePoints = existingCustomer?.loyalty_points || 0;
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);

  const maxRedeemablePoints = Math.min(
    availablePoints,
    Math.floor((order.total_amount * maxRedemptionPct) / (100 * redemptionValue))
  );
  const pointsDiscount = redeemPoints ? Math.min(pointsToRedeem, maxRedeemablePoints) * redemptionValue : 0;
  const finalAmount = Math.max(0, order.total_amount - pointsDiscount);
  const pointsEarned = loyaltyEnabled ? Math.round((finalAmount / 100) * pointsPer100) : 0;

  // Keep state synchronized with incoming order prop
  useEffect(() => {
    setCustomerPhone(order.customer?.phone || '');
    setCustomerName(order.customer?.name || (order.customer?.phone ? 'Valued Guest' : ''));
    setCashTendered(String(order.total_amount));
    setIsSettled(order.payment_status === 'paid');
    setPhoneError('');
    setRedeemPoints(false);
    setPointsToRedeem(0);
  }, [order]);

  if (!isOpen) return null;

  const cashGiven = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, cashGiven - order.total_amount);

  const handlePrint = async () => {
    const rollWidth = settings.cashier_printer_paper_width || settings.thermal_printer_paper_width || 80;
    const html = generateBillThermalHtml({
      order,
      settings,
      customerName,
      customerPhone,
    });
    await printThermalDocument({
      html,
      title: `Invoice - ${order.order_number}`,
      rollWidthMm: rollWidth,
    });
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const { pdf, filename } = await generateInvoicePdf({
        elementId: 'thermal-receipt-print-area',
        order,
        settings,
        customerName,
        customerPhone,
      });
      pdf.save(filename);
    } catch (err) {
      console.error('Failed to download invoice PDF:', err);
      toast.error('PDF Generation Failed', 'Could not generate PDF. Please try again or use Print to PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleSettle = () => {
    updatePaymentStatus(order.id, 'paid');
    updateOrderStatus(order.id, 'completed');
    setIsSettled(true);

    // If phone is provided, make sure customer is upserted to Supabase & linked to order
    if (customerPhone) {
      const cleanPhone = customerPhone.replace(/\D/g, '');
      if (cleanPhone.length >= 10) {
        // Calculate points delta: earned - redeemed
        const redeemedQty = redeemPoints ? Math.min(pointsToRedeem, maxRedeemablePoints) : 0;
        const currentPts = existingCustomer?.loyalty_points || 0;
        const newPoints = Math.max(0, currentPts - redeemedQty + pointsEarned);

        upsertCustomer({
          phone: cleanPhone,
          name: customerName,
          loyalty_points: newPoints,
        });
        fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: order.id,
            order_number: order.order_number,
            payment_status: 'paid',
            order_status: 'completed',
            customer_phone: cleanPhone,
            customer_name: customerName,
          }),
        }).catch(console.error);
      }
    }

    if (onPaymentComplete) {
      onPaymentComplete(selectedMethod);
    }
  };

  const handleWhatsAppShare = async () => {
    const rawPhone = customerPhone || order.customer?.phone || '';
    const cleanPhone = rawPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setPhoneError('Please enter a valid 10-digit customer mobile number below');
      const inputEl = document.getElementById('receipt-cust-phone');
      inputEl?.focus();
      return;
    }
    setPhoneError('');

    // Save customer to Supabase and link to order
    upsertCustomer({ phone: cleanPhone, name: customerName });
    fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: order.id,
        order_number: order.order_number,
        customer_phone: cleanPhone,
        customer_name: customerName,
      }),
    }).catch(console.error);

    setIsGeneratingPdf(true);
    let cloudPdfUrl = '';
    let pdfBlob: Blob | null = null;
    let filename = `Invoice-${order.order_number}.pdf`;

    try {
      // 1. Generate official 80mm PDF in memory (WITHOUT downloading to cashier PC)
      const { pdf, filename: fname } = await generateInvoicePdf({
        elementId: 'thermal-receipt-print-area',
        order,
        settings,
        customerName,
        customerPhone,
      });
      filename = fname;
      pdfBlob = pdf.output('blob');

      // 2. Upload to Supabase public storage bucket
      const formData = new FormData();
      formData.append('file', pdfBlob, filename);
      formData.append('order_number', order.order_number);

      const uploadRes = await fetch('/api/invoices/upload', {
        method: 'POST',
        body: formData,
      });

      if (uploadRes.ok) {
        const uploadData = await uploadRes.json();
        if (uploadData.publicUrl) {
          cloudPdfUrl = uploadData.publicUrl;
        }
      }
    } catch (err) {
      console.warn('Could not generate or upload PDF to cloud:', err);
    } finally {
      setIsGeneratingPdf(false);
    }

    const recipientName = customerName || order.customer?.name || 'Valued Guest';
    // Live public cloud PDF URL accessible anywhere on customer's phone
    const finalPdfUrl =
      cloudPdfUrl ||
      (typeof window !== 'undefined'
        ? `${window.location.origin}/invoice/${order.order_number}`
        : '');

    const itemsSummary = (order.items || [])
      .map((it) => `  * ${it.quantity}x ${it.item_name} - Rs. ${it.subtotal.toFixed(2)}`)
      .join('\n');

    // Clean, universally supported WhatsApp text format (no corrupted diamond symbols)
    const greetingMessage =
      `*THANK YOU FOR VISITING ${settings.cafe_name.toUpperCase()}!*\n\n` +
      `Dear *${recipientName}*,\n` +
      `We hope you had a wonderful time and loved our food & coffee today! It was an absolute pleasure serving you.\n\n` +
      `--------------------------------------\n` +
      `*TAX INVOICE BILL SUMMARY*\n` +
      `--------------------------------------\n` +
      `* Invoice No: #${order.order_number}\n` +
      `* Date: ${new Date(order.created_at).toLocaleDateString('en-IN')} at ${new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n` +
      `* Type: ${order.order_type.toUpperCase()}${order.table ? ` (Table ${order.table.table_number})` : ''}\n` +
      `* Payment Mode: ${selectedMethod.toUpperCase()} (PAID [OK])\n\n` +
      `*ITEMS ORDERED:*\n` +
      `${itemsSummary}\n\n` +
      `--------------------------------------\n` +
      `* Subtotal: Rs. ${Number(order.subtotal || 0).toFixed(2)}\n` +
      (Number(order.discount_amount || 0) > 0 ? `* Discount: -Rs. ${Number(order.discount_amount || 0).toFixed(2)}\n` : '') +
      (Number(order.tax_amount || 0) > 0 ? `* GST (${(Number(settings.default_cgst_rate) || 2.5) + (Number(settings.default_sgst_rate) || 2.5)}%): Rs. ${Number(order.tax_amount || 0).toFixed(2)}\n` : '') +
      `*FINAL AMOUNT PAID: Rs. ${Number(order.total_amount || 0).toFixed(2)}*\n` +
      `--------------------------------------\n\n` +
      (finalPdfUrl
        ? `*DOWNLOAD OFFICIAL GST PDF INVOICE:*\n` +
          `>> ${finalPdfUrl}\n\n`
        : '') +
      `Thank you for visiting! Please visit us again soon.\n\n` +
      `*${settings.cafe_name}*\n` +
      `${settings.address ? `${settings.address}\n` : ''}` +
      `${settings.phone ? `Ph: ${settings.phone}\n` : ''}` +
      (settings.gstin ? `GSTIN: ${settings.gstin}` : '');

    // Copy to clipboard for instant backup
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(greetingMessage);
      }
    } catch (e) {}

    // Open WhatsApp directly to the recipient phone number (never intercept with Windows OS Share)
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const encoded = encodeURIComponent(greetingMessage);
    const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encoded}`;
    
    const waWin = window.open(whatsappUrl, '_blank');
    if (!waWin || waWin.closed || typeof waWin.closed === 'undefined') {
      // If popup blocker intervened, redirect current window or inform user
      window.location.href = whatsappUrl;
    }
    toast.success('WhatsApp Bill Sent', `Invoice sent to +${formattedPhone}!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 overflow-hidden border border-zinc-200 animate-in fade-in zoom-in-95 max-h-[94vh] relative">
        {/* Top-Right Close Window Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-3 right-3 z-30 p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 transition-colors shadow-sm cursor-pointer"
          title="Close Window (Esc)"
          aria-label="Close bill settlement"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Payment Settlement Controls */}
        <div className="p-4 sm:p-6 bg-zinc-50 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200 overflow-y-auto max-h-[60vh] md:max-h-[90vh]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h2 className="text-base font-bold text-zinc-900">Order Payment Settlement</h2>
              <span className="text-xs font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                {order.order_number}
              </span>
            </div>

            {/* Total Payable Display */}
            <div className="my-4 p-4 rounded-xl bg-amber-600 text-white shadow-md shadow-amber-600/20 text-center">
              <p className="text-xs text-amber-100 uppercase tracking-wider font-medium">
                Total Payable Amount
              </p>
              <div className="text-3xl font-black mt-1">{formatCurrency(order.total_amount)}</div>
              <p className="text-[11px] text-amber-200 mt-1">
                Incl. CGST {settings.default_cgst_rate}% + SGST {settings.default_sgst_rate}%
              </p>
            </div>

            {/* Customer Details for WhatsApp Bill */}
            <div className={`p-3 bg-white rounded-xl border mb-3 space-y-2 transition-all ${
              phoneError ? 'border-rose-400 ring-2 ring-rose-200' : 'border-zinc-200'
            }`}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-700" />
                  Customer Mobile for WhatsApp Bill
                </label>
                {customerPhone && customerPhone.length >= 10 && (
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                    Ready for WhatsApp
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Input
                    id="receipt-cust-phone"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (phoneError) setPhoneError('');
                    }}
                    placeholder="Mobile (10 digits)"
                    className="h-8 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest Name"
                    className="h-8 text-xs font-semibold"
                  />
                </div>
              </div>
              {phoneError && (
                <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {phoneError}
                </p>
              )}
            </div>

            {/* ── Loyalty Points Block (Pro feature) ── */}
            {loyaltyEnabled && !isSettled && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2 mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Gift className="w-3.5 h-3.5" />
                    Loyalty Points
                  </div>
                  {availablePoints >= minRedemption && (
                    <button
                      onClick={() => {
                        setRedeemPoints(!redeemPoints);
                        if (!redeemPoints) setPointsToRedeem(maxRedeemablePoints);
                        else setPointsToRedeem(0);
                      }}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${redeemPoints ? 'bg-amber-600 text-white border-amber-700' : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-100'}`}
                    >
                      {redeemPoints ? '✓ Redeeming' : 'Redeem Points'}
                    </button>
                  )}
                </div>

                {existingCustomer ? (
                  <div className="text-xs text-amber-800 space-y-1">
                    <div className="flex justify-between">
                      <span>Available balance</span>
                      <span className="font-bold">{availablePoints.toLocaleString()} pts</span>
                    </div>
                    {redeemPoints && availablePoints >= minRedemption && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="shrink-0">Redeem:</span>
                        <input
                          type="number"
                          min={minRedemption}
                          max={maxRedeemablePoints}
                          value={pointsToRedeem}
                          onChange={(e) => setPointsToRedeem(Math.min(maxRedeemablePoints, Math.max(0, Number(e.target.value))))}
                          className="w-20 h-7 text-xs text-center border border-amber-300 rounded-lg bg-white font-mono font-bold"
                        />
                        <span className="text-amber-700">pts = <strong>−{formatCurrency(pointsDiscount)}</strong></span>
                      </div>
                    )}
                    {availablePoints < minRedemption && (
                      <p className="text-[11px] text-amber-600">{minRedemption - availablePoints} more pts needed to redeem</p>
                    )}
                    <div className="flex justify-between pt-1 border-t border-amber-200">
                      <span>Will earn this order</span>
                      <span className="font-bold text-emerald-700">+{pointsEarned} pts</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-700">
                    <Sparkles className="w-3 h-3 inline mr-0.5" />
                    Enter customer mobile to earn <strong>{pointsEarned} pts</strong> on this order
                  </p>
                )}
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="space-y-2 mb-3">
              <label className="text-xs font-semibold text-zinc-700 block">Select Payment Mode</label>              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'upi', label: 'UPI / Dynamic QR', icon: Smartphone },
                  { id: 'cash', label: 'Cash in Hand', icon: IndianRupee },
                  { id: 'card', label: 'Debit / Credit Card', icon: CreditCard },
                  { id: 'split', label: 'Split Payment', icon: Split },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m.id as any)}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-semibold transition-all ${
                        active
                          ? 'border-amber-600 bg-amber-50 text-amber-900 ring-2 ring-amber-500/30'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-amber-700" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cash Calculator when Cash is selected */}
            {selectedMethod === 'cash' && (
              <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2 mb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-700">Cash Received from Guest:</span>
                  <div className="w-28">
                    <Input
                      type="number"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="h-8 text-right font-mono font-bold"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-xs">
                  <span className="font-semibold text-zinc-600">Change Due to Return:</span>
                  <span className={`font-mono font-bold text-sm ${changeDue > 0 ? 'text-amber-700' : 'text-zinc-700'}`}>
                    {formatCurrency(changeDue)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-3 border-t border-zinc-200">
            {/* Loyalty discount summary */}
            {!isSettled && loyaltyEnabled && redeemPoints && pointsDiscount > 0 && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1"><Gift className="w-3.5 h-3.5" /> Loyalty Discount</span>
                <span>−{formatCurrency(pointsDiscount)} → Pay <strong>{formatCurrency(finalAmount)}</strong></span>
              </div>
            )}
            {!isSettled ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleSettle}
                className="w-full text-sm font-bold shadow-md"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirm Payment &amp; Settle Bill
              </Button>
            ) : (
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-center text-xs font-bold flex items-center justify-center gap-2 border border-emerald-200">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Bill Settled ({selectedMethod.toUpperCase()})
                {loyaltyEnabled && pointsEarned > 0 && (
                  <span className="ml-2 bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-[10px] border border-amber-200">
                    +{pointsEarned} pts earned 🎁
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={handlePrint}
                className="text-xs px-2"
                title="Print thermal receipt"
              >
                <Printer className="w-3.5 h-3.5 mr-1" />
                Print Bill
              </Button>

              <Button
                variant="outline"
                size="md"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="text-xs px-2 border-amber-300 bg-amber-50/50 text-amber-900 hover:bg-amber-100 font-semibold"
                title="Download 80mm GST Invoice PDF"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-amber-700" />
                {isGeneratingPdf ? 'PDF...' : 'PDF Bill'}
              </Button>

              <Button
                variant="primary"
                size="md"
                onClick={handleWhatsAppShare}
                disabled={isGeneratingPdf}
                className="text-xs px-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20"
                title="Send official greeting message, tax breakdown & PDF bill to WhatsApp"
              >
                <MessageSquare className="w-3.5 h-3.5 mr-1" />
                {isGeneratingPdf ? 'Sending...' : 'WhatsApp Bill'}
              </Button>
            </div>

            <p className="text-[10px] text-zinc-500 text-center pt-1">
              💬 <b>WhatsApp:</b> Pre-fills warm greeting, invoice summary &amp; auto-downloads official PDF!
            </p>

            <Button variant="ghost" size="sm" onClick={onClose} className="w-full text-xs text-zinc-500">
              Close Window
            </Button>
          </div>
        </div>

        {/* Right Side: Authentic 80mm Thermal Receipt Preview */}
        <div className="p-6 bg-white overflow-y-auto max-h-[50vh] md:max-h-[90vh] flex justify-center">
          <div
            id="thermal-receipt-print-area"
            className="w-[80mm] max-w-full font-mono text-[11px] leading-tight text-black border border-dashed border-zinc-300 p-4 rounded-lg bg-white shadow-sm"
          >
            {/* Header / Cafe Info */}
            <div className="text-center pb-2 border-b border-black">
              {settings.logo_url && (
                <div className="flex justify-center mb-2">
                  <img
                    src={settings.logo_url}
                    alt={settings.cafe_name}
                    className="h-14 w-14 rounded-full object-cover border border-zinc-200"
                    crossOrigin="anonymous"
                  />
                </div>
              )}
              <h3 className="font-black text-sm uppercase tracking-wide">
                {settings.cafe_name}
              </h3>
              {settings.legal_entity_name && (
                <p className="text-[10px] text-zinc-600">{settings.legal_entity_name}</p>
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
              {(customerPhone || order.customer?.phone) && (
                <div className="text-[10px] font-bold">
                  CUST: {customerName || order.customer?.name || 'Guest'} ({customerPhone || order.customer?.phone})
                </div>
              )}
            </div>

            {/* Itemized Table */}
            <div className="pt-2 pb-3 mb-2 border-b border-black">
              <div className="flex justify-between font-bold pb-1.5 mb-1.5 border-b border-dashed border-zinc-400 text-[10px]">
                <span className="w-1/2">ITEM</span>
                <span className="w-12 text-center">QTY</span>
                <span className="w-16 text-right">AMT</span>
              </div>
              <div className="space-y-1.5">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="py-0.5">
                    <div className="flex justify-between text-[10px] leading-normal">
                      <span className="w-1/2 font-semibold truncate">
                        {item.item_name}
                        {item.variant_name ? ` (${item.variant_name})` : ''}
                      </span>
                      <span className="w-12 text-center font-bold">x{item.quantity}</span>
                      <span className="w-16 text-right font-semibold">
                        ₹{Number(item.subtotal || (Number(item.unit_price || 0) * Number(item.quantity || 1)) || 0).toFixed(2)}
                      </span>
                    </div>
                    {item.special_instructions && (
                      <p className="text-[9px] text-zinc-600 pl-1 mt-0.5">
                        * {item.special_instructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations & GST Breakdown */}
            <div className="py-2 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{Number(order.subtotal || 0).toFixed(2)}</span>
              </div>
              {Number(order.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-zinc-600">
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

              {/* NET TOTAL with safe vertical margins & borders */}
              <div className="mt-3 pt-2 pb-2 border-t border-b border-black flex justify-between font-black text-xs">
                <span>NET TOTAL:</span>
                <span>₹{Number(order.total_amount || 0).toFixed(2)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-3 space-y-1 text-[9px]">
              <p className="font-semibold">{settings.invoice_footer_message}</p>
              <p className="text-[8px] text-zinc-500">GST Invoice generated concurrency-safe</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
