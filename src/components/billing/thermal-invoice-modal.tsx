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
  const { settings, orders, updatePaymentStatus, updateOrderStatus, upsertCustomer, customers } = useCafeStore();
  const liveOrder = React.useMemo(
    () =>
      orders.find(
        (o) =>
          o.id === order.id ||
          (order.kot_number && o.kot_number === order.kot_number) ||
          (order.table_id &&
            o.table_id === order.table_id &&
            o.payment_status === 'unpaid' &&
            o.order_status !== 'cancelled')
      ) || order,
    [orders, order]
  );
  const { tenant } = useAuthStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('upi');
  const [cashTendered, setCashTendered] = useState<string>(String(order.total_amount));
  const [isSettled, setIsSettled] = useState(order.payment_status === 'paid');
  const [isSettling, setIsSettling] = useState(false);

  // Customer phone & name for WhatsApp delivery and receipt
  const [customerPhone, setCustomerPhone] = useState(order.customer?.phone || '');
  const [customerName, setCustomerName] = useState(order.customer?.name || 'Valued Guest');
  const [phoneError, setPhoneError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Loyalty points state (Pro plan only)
  const resolvedPlan = (
    tenant?.plan ||
    (typeof window !== 'undefined' ? localStorage.getItem('tenant_plan') : '') ||
    'starter'
  ).toLowerCase();
  const isProPlan = resolvedPlan === 'pro' || resolvedPlan === 'enterprise';
  const loyaltyEnabled = isProPlan && (settings.loyalty_enabled ?? true);
  const pointsPer100 = settings.loyalty_points_per_100 ?? 10;
  const redemptionValue = settings.loyalty_redemption_value ?? 0.1; // 10 points = ₹1
  const minRedemption = settings.loyalty_min_redemption ?? 100;   // 100 points minimum
  const maxRedemptionPct = settings.loyalty_max_redemption_pct ?? 50;

  // Find existing customer by 10-digit phone or linked order customer
  const cleanTypedPhone = customerPhone.replace(/\D/g, '');
  const existingCustomer =
    cleanTypedPhone.length >= 10
      ? customers.find((c) => c.phone.replace(/\D/g, '').endsWith(cleanTypedPhone.slice(-10)))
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
  const appliedPoints = loyaltyEnabled && redeemPoints && availablePoints >= minRedemption ? Math.min(pointsToRedeem, maxRedeemablePoints) : 0;
  const pointsDiscount = Math.round(appliedPoints * redemptionValue * 100) / 100;
  const finalAmount = Math.max(0, Math.round((order.total_amount - pointsDiscount) * 100) / 100);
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
  const changeDue = Math.max(0, cashGiven - finalAmount);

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

  const handleSettle = async () => {
    if (isSettling || isSettled) return;
    setIsSettling(true);

    // If phone is provided (typed or already on order), upsert customer & update loyalty points
    const rawPhone = customerPhone || order.customer?.phone || '';
    const rawDigits = rawPhone.replace(/\D/g, '');
    const cleanPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
    const resolvedName = customerName.trim() || existingCustomer?.name || order.customer?.name || 'Valued Guest';

    if (cleanPhone.length >= 10) {
      const redeemedQty = loyaltyEnabled ? appliedPoints : 0;
      const currentPts = existingCustomer?.loyalty_points || 0;
      const welcomePts = !existingCustomer && loyaltyEnabled ? (settings.loyalty_welcome_bonus ?? 0) : 0;
      const newPoints = loyaltyEnabled
        ? Math.max(0, currentPts - redeemedQty + pointsEarned + welcomePts)
        : currentPts;

      upsertCustomer({
        phone: cleanPhone,
        name: resolvedName,
        loyalty_points: newPoints,
      });

      if (loyaltyEnabled && (pointsEarned > 0 || redeemedQty > 0)) {
        toast.success(
          'Loyalty Points Updated',
          `${resolvedName}: +${pointsEarned} pts${redeemedQty > 0 ? ` (−${redeemedQty} redeemed)` : ''} • Balance: ${newPoints} pts`
        );
      }
    }

    // Update local store immediately using liveOrder.id (resolved DB UUID if synced)
    updatePaymentStatus(liveOrder.id, 'paid');
    updateOrderStatus(liveOrder.id, 'completed');
    setIsSettled(true);

    // Persist final settlement + customer + discount cleanly in a single awaited PATCH
    try {
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: liveOrder.id,
          order_number: liveOrder.order_number,
          kot_number: liveOrder.kot_number,
          payment_status: 'paid',
          order_status: 'completed',
          payment_method: selectedMethod,
          ...(cleanPhone.length >= 10 ? { customer_phone: cleanPhone, customer_name: resolvedName } : {}),
          discount_amount: (Number(liveOrder.discount_amount) || 0) + pointsDiscount,
          total_amount: finalAmount,
        }),
      });
    } catch (err) {
      console.error('Settlement sync error:', err);
    } finally {
      setIsSettling(false);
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

    // Clean, universally supported WhatsApp text format (no corrupted diamond symbols)
    const greetingMessage =
      `*THANK YOU FOR VISITING ${settings.cafe_name.toUpperCase()}!*\n\n` +
      `Dear *${recipientName}*,\n` +
      `We hope you had a wonderful time and loved our food & coffee today! It was an absolute pleasure serving you.\n\n` +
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
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 overflow-hidden border border-[#E3E7DF] animate-in fade-in zoom-in-95 max-h-[94vh] relative">
        {/* Top-Right Close Window Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-3 right-3 z-30 p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[#656D5E] hover:text-[#1A2E05] transition-colors shadow-sm cursor-pointer"
          title="Close Window (Esc)"
          aria-label="Close bill settlement"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Payment Settlement Controls */}
        <div className="p-4 sm:p-6 bg-[#FFF8EC] flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#E3E7DF] overflow-y-auto max-h-[60vh] md:max-h-[90vh]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E7DF]">
              <h2 className="text-base font-bold text-[#1A2E05]">Order Payment Settlement</h2>
              <span className="text-xs font-mono font-bold bg-[#ECFCCB] text-[#1A2E05] px-2 py-0.5 rounded">
                {order.order_number}
              </span>
            </div>

            {/* Total Payable Display */}
            <div className="my-4 p-4 rounded-xl bg-[#3F6212] text-white shadow-md shadow-amber-600/20 text-center">
              <p className="text-xs text-[#ECFCCB] uppercase tracking-wider font-medium">
                Total Payable Amount
              </p>
              <div className="text-3xl font-black mt-1">{formatCurrency(finalAmount)}</div>
              {pointsDiscount > 0 ? (
                <p className="text-[11px] text-[#ECFCCB] mt-1 font-medium">
                  Original {formatCurrency(order.total_amount)} − {formatCurrency(pointsDiscount)} Loyalty ({appliedPoints} pts)
                </p>
              ) : (
                <p className="text-[11px] text-[#ECFCCB] mt-1">
                  Incl. CGST {settings.default_cgst_rate}% + SGST {settings.default_sgst_rate}%
                </p>
              )}
            </div>

            {/* Customer Details for WhatsApp Bill */}
            <div className={`p-3 bg-white rounded-xl border mb-3 space-y-2 transition-all ${
              phoneError ? 'border-rose-400 ring-2 ring-rose-200' : 'border-[#E3E7DF]'
            }`}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#3F6212]" />
                  Customer Mobile for WhatsApp Bill
                </label>
                {customerPhone && customerPhone.length >= 10 && (
                  <div className="flex items-center gap-1.5">
                    {existingCustomer && (
                      <span className="text-[10px] text-[#3F6212] font-bold bg-[#ECFCCB] px-1.5 py-0.5 rounded">
                        Returning Guest
                      </span>
                    )}
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                      Ready for WhatsApp
                    </span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Input
                    id="receipt-cust-phone"
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomerPhone(val);
                      if (phoneError) setPhoneError('');
                      const digits = val.replace(/\D/g, '');
                      if (digits.length >= 10) {
                        const matched = customers.find((c) =>
                          c.phone.replace(/\D/g, '').endsWith(digits.slice(-10))
                        );
                        if (matched?.name) {
                          setCustomerName(matched.name);
                        }
                      }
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
              <div className="p-3 bg-[#FFF8EC] rounded-xl border border-[#E3E7DF] space-y-2 mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A2E05]">
                    <Gift className="w-3.5 h-3.5 text-[#3F6212]" />
                    <span>Loyalty Points</span>
                    <span className="text-[10px] font-normal text-[#656D5E]">
                      ({Math.round(1 / redemptionValue)} pts = ₹1)
                    </span>
                  </div>
                  {availablePoints >= minRedemption && maxRedeemablePoints >= 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !redeemPoints;
                        setRedeemPoints(next);
                        setPointsToRedeem(next ? maxRedeemablePoints : 0);
                      }}
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${redeemPoints ? 'bg-[#3F6212] text-white border-[#3F6212]' : 'bg-white text-[#3F6212] border-[#D9F99D] hover:bg-[#ECFCCB]'}`}
                    >
                      {redeemPoints ? '✓ Redeeming' : 'Redeem Points'}
                    </button>
                  )}
                </div>

                {existingCustomer ? (
                  <div className="text-xs text-[#3F6212] space-y-1.5">
                    <div className="flex justify-between">
                      <span>Available balance</span>
                      <span className="font-bold">
                        {availablePoints.toLocaleString()} pts (≈ {formatCurrency(availablePoints * redemptionValue)})
                      </span>
                    </div>
                    {redeemPoints && availablePoints >= minRedemption && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="shrink-0">Use pts:</span>
                          <input
                            type="number"
                            step={10}
                            min={0}
                            max={maxRedeemablePoints}
                            value={pointsToRedeem}
                            onChange={(e) => setPointsToRedeem(Math.min(maxRedeemablePoints, Math.max(0, Number(e.target.value))))}
                            className="w-24 h-7 text-xs text-center border border-[#D9F99D] rounded-lg bg-white font-mono font-bold text-[#1A2E05]"
                          />
                          <span className="text-[#3F6212]">= <strong>−{formatCurrency(pointsDiscount)}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {[
                            { label: 'Max', val: maxRedeemablePoints },
                            ...(maxRedeemablePoints >= 500 ? [{ label: '500 pts (₹50)', val: 500 }] : []),
                            ...(maxRedeemablePoints >= 100 ? [{ label: '100 pts (₹10)', val: 100 }] : []),
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setPointsToRedeem(preset.val)}
                              className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#E3E7DF] hover:bg-[#ECFCCB] text-[#1A2E05] font-medium cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {availablePoints < minRedemption && (
                      <p className="text-[11px] text-[#656D5E]">
                        {(minRedemption - availablePoints).toLocaleString()} more pts needed to redeem (min {minRedemption.toLocaleString()} pts)
                      </p>
                    )}
                    <div className="flex justify-between pt-1 border-t border-[#E3E7DF]">
                      <span>Will earn this order</span>
                      <span className="font-bold text-emerald-700">+{pointsEarned} pts</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#3F6212]">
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
                          ? 'border-amber-600 bg-[#FFF8EC] text-[#1A2E05] ring-2 ring-[#3F6212]/30'
                          : 'border-[#E3E7DF] bg-white text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-[#3F6212]" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cash Calculator when Cash is selected */}
            {selectedMethod === 'cash' && (
              <div className="p-3 bg-white rounded-xl border border-[#E3E7DF] space-y-2 mb-3">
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
                <div className="flex items-center justify-between pt-2 border-t border-[#E3E7DF] text-xs">
                  <span className="font-semibold text-[#656D5E]">Change Due to Return:</span>
                  <span className={`font-mono font-bold text-sm ${changeDue > 0 ? 'text-[#3F6212]' : 'text-zinc-700'}`}>
                    {formatCurrency(changeDue)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-3 border-t border-[#E3E7DF]">
            {/* Loyalty discount summary */}
            {!isSettled && loyaltyEnabled && redeemPoints && pointsDiscount > 0 && (
              <div className="p-2 bg-[#FFF8EC] border border-[#E3E7DF] rounded-lg text-xs text-[#1A2E05] flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1"><Gift className="w-3.5 h-3.5" /> Loyalty Discount</span>
                <span>−{formatCurrency(pointsDiscount)} → Pay <strong>{formatCurrency(finalAmount)}</strong></span>
              </div>
            )}
            {!isSettled ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleSettle}
                disabled={isSettling}
                className="w-full text-sm font-bold shadow-md"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {isSettling ? 'Settling Bill...' : 'Confirm Payment & Settle Bill'}
              </Button>
            ) : (
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-center text-xs font-bold flex items-center justify-center gap-2 border border-emerald-200">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Bill Settled ({selectedMethod.toUpperCase()})
                {loyaltyEnabled && pointsEarned > 0 && (
                  <span className="ml-2 bg-[#ECFCCB] text-[#3F6212] px-2 py-0.5 rounded-full text-[10px] border border-[#E3E7DF]">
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
                className="text-xs px-2 border-[#D9F99D] bg-[#FFF8EC] text-[#1A2E05] hover:bg-[#ECFCCB] font-semibold"
                title="Download 80mm GST Invoice PDF"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-[#3F6212]" />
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

            <p className="text-[10px] text-[#656D5E] text-center pt-1">
              💬 <b>WhatsApp:</b> Pre-fills warm greeting, invoice summary &amp; auto-downloads official PDF!
            </p>

            <Button variant="ghost" size="sm" onClick={onClose} className="w-full text-xs text-[#656D5E]">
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
                      <p className="text-[9px] text-[#656D5E] pl-1 mt-0.5">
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
              {(Number(order.discount_amount || 0) + pointsDiscount) > 0 && (
                <div className="flex justify-between text-[#656D5E]">
                  <span>Discount{pointsDiscount > 0 ? ` (Loyalty ${appliedPoints} pts)` : ''}:</span>
                  <span>-₹{(Number(order.discount_amount || 0) + pointsDiscount).toFixed(2)}</span>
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
                <span>₹{finalAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-3 space-y-1 text-[9px]">
              <p className="font-semibold">{settings.invoice_footer_message}</p>
              <p className="text-[8px] text-[#656D5E]">GST Invoice generated concurrency-safe</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
