'use client';

import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Crown,
  Check,
  RefreshCw,
  Calendar,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Receipt,
  LogOut,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store/auth-store';
import { SaaSPlan } from '@/types/saas';
import { logoutAction } from '@/app/(auth)/actions';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PaymentRecord {
  id: string;
  plan_id: string;
  billing_cycle: string;
  amount: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  status: string;
  created_at: string;
  paid_at: string | null;
}

export default function SubscriptionPage() {
  const { currentProfile, fetchCurrentSession } = useAuthStore();
  const [plans, setPlans] = useState<SaaSPlan[]>([]);
  const [tenantInfo, setTenantInfo] = useState<any>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [loading, setLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isOnboarding, setIsOnboarding] = useState(false);

  // Load Razorpay Checkout JS
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('onboarding') === '1') {
        setIsOnboarding(true);
      }
      if (!document.getElementById('razorpay-checkout-js')) {
        const script = document.createElement('script');
        script.id = 'razorpay-checkout-js';
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
      }
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      await fetchCurrentSession();
      const [pricingRes, histRes] = await Promise.all([
        fetch('/api/pricing', { cache: 'no-store' }).then((r) => r.json()),
        fetch('/api/razorpay/history', { cache: 'no-store' }).then((r) => r.json()),
      ]);
      setPlans(pricingRes.plans || []);
      setTenantInfo(histRes.tenant || null);
      setPayments(histRes.payments || []);
    } catch {
      setErrorMsg('Failed to load subscription details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePayWithRazorpay = async (plan: SaaSPlan) => {
    setErrorMsg('');
    setSuccessMsg('');
    setPayingPlanId(plan.id);

    try {
      const orderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, billingCycle }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setErrorMsg(orderData.error || 'Could not initiate Razorpay order.');
        setPayingPlanId(null);
        return;
      }

      if (!window.Razorpay) {
        setErrorMsg('Razorpay Checkout SDK is still loading. Please try again in a moment.');
        setPayingPlanId(null);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CafeSync SaaS',
        description: `${orderData.planName} (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`,
        order_id: orderData.orderId,
        prefill: {
          name: currentProfile?.full_name || tenantInfo?.name || '',
          email: currentProfile?.email || '',
          contact: currentProfile?.phone || '',
        },
        theme: {
          color: '#7A242B',
        },
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setErrorMsg(verifyData.error || 'Payment verification failed.');
            } else {
              setSuccessMsg(
                `Payment successful! Your ${orderData.planName} plan is now active. Redirecting to Dashboard...`
              );
              await fetchCurrentSession();
              await loadData();
              if (isOnboarding || tenantInfo?.subscription_status === 'paused') {
                setTimeout(() => {
                  window.location.href = '/dashboard';
                }, 1200);
              }
            }
          } catch {
            setErrorMsg('Error verifying payment. Contact support if amount was deducted.');
          } finally {
            setPayingPlanId(null);
          }
        },
        modal: {
          ondismiss: function () {
            setPayingPlanId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        setErrorMsg(resp?.error?.description || 'Payment failed. Please try again.');
        setPayingPlanId(null);
      });
      rzp.open();
    } catch {
      setErrorMsg('Network error starting Razorpay checkout.');
      setPayingPlanId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <RefreshCw className="w-6 h-6 animate-spin text-[#3F6212]" />
      </div>
    );
  }

  const currentPlanId = tenantInfo?.plan || 'trial';
  const expiryDate = tenantInfo?.trial_ends_at ? new Date(tenantInfo.trial_ends_at) : null;
  const hasFutureTrial = Boolean(expiryDate && expiryDate.getTime() > Date.now());
  const isTrialActive =
    hasFutureTrial &&
    (tenantInfo?.subscription_status === 'trialing' ||
      tenantInfo?.subscription_status === 'paused' ||
      payments.length === 0);
  const isPaywall =
    isOnboarding ||
    tenantInfo?.subscription_status === 'canceled' ||
    (tenantInfo?.subscription_status === 'paused' && !hasFutureTrial);

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6">
      {/* Clean Onboarding Top Bar (when dashboard sidebar is hidden) */}
      {isPaywall && (
        <div className="flex items-center justify-between pb-4 border-b border-[#E3E7DF]/70">
          <div className="flex items-center gap-3">
            <img src="/icon.png" alt="CafeSync" className="h-10 w-10 rounded-full shadow-xs" />
            <div>
              <span className="font-extrabold text-base text-[#1A2E05] block leading-tight">
                CafeSync — Activate Your Plan
              </span>
              <span className="text-xs text-[#656D5E]">
                Signed in as {currentProfile?.email || tenantInfo?.name}
              </span>
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A2E05] flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-[#3F6212]" />
            Subscription & Billing
          </h1>
          <p className="text-sm text-[#656D5E] mt-1">
            Upgrade or renew your cafe plan securely via Razorpay (UPI, Cards, NetBanking).
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="inline-flex items-center bg-white border border-[#E3E7DF] p-1 rounded-xl shadow-xs self-start">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              billingCycle === 'monthly'
                ? 'bg-[#3F6212] text-white shadow-xs'
                : 'text-[#656D5E] hover:text-[#1A2E05]'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              billingCycle === 'yearly'
                ? 'bg-[#3F6212] text-white shadow-xs'
                : 'text-[#656D5E] hover:text-[#1A2E05]'
            }`}
          >
            <span>Yearly</span>
            <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full text-[10px]">
              Save
            </span>
          </button>
        </div>
      </div>

      {/* Onboarding Banner for Unsubscribed / Paused Accounts */}
      {isPaywall && (
        <div className="p-4 rounded-2xl bg-[#FFF8EC] border-2 border-[#BEF264] text-[#1A2E05] flex items-center gap-3 shadow-sm">
          <Crown className="w-5 h-5 text-[#3F6212] shrink-0" />
          <div className="text-xs">
            <p className="font-extrabold text-sm">Complete Your Subscription to Unlock Dashboard</p>
            <p className="text-[#3F6212] mt-0.5">
              Choose a plan below and complete your payment via Razorpay to start using CafeSync POS.
            </p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Current Plan Summary (only when already active, not during unpaid onboarding) */}
      {!isPaywall && (
      <Card className="border-[#E3E7DF] bg-gradient-to-r from-amber-50/70 to-white">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#3F6212] text-white flex items-center justify-center shadow-sm">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E] whitespace-nowrap">
                  Current Plan:
                </span>
                <Badge className="bg-[#ECFCCB] text-[#1A2E05] border-[#D9F99D] uppercase font-black">
                  {currentPlanId}
                </Badge>
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 uppercase text-[10px]">
                  {isTrialActive ? 'TRIAL ACTIVE' : tenantInfo?.subscription_status || 'active'}
                </Badge>
              </div>
              <p className="text-xs text-[#656D5E] mt-1 flex flex-wrap items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#3F6212] shrink-0" />
                {expiryDate ? (
                  <>
                    <span className="whitespace-nowrap">
                      {isTrialActive ? 'Trial expires:' : 'Valid until:'}
                    </span>{' '}
                    <b className="text-[#1A2E05]">
                      {expiryDate.toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      at{' '}
                      {expiryDate.toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </b>
                  </>
                ) : (
                  'Active Subscription'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#656D5E]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Secured by Razorpay</span>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {plans.map((plan) => {
          const isCurrent = !isPaywall && currentPlanId === plan.id;
          const monthly = Number(plan.monthly_price) || 0;
          const yearlyRate = Number(plan.yearly_price) || monthly;
          const payableAmount = billingCycle === 'yearly' ? Math.round(yearlyRate * 12) : monthly;
          const discountPct =
            monthly > 0 && yearlyRate < monthly
              ? Math.round(((monthly - yearlyRate) / monthly) * 100)
              : 0;

          return (
            <Card
              key={plan.id}
              className={`rounded-3xl flex flex-col justify-between relative transition-all ${
                plan.is_popular
                  ? 'border-2 border-[#3F6212] shadow-lg bg-white'
                  : 'border-[#E3E7DF] bg-white'
              }`}
            >
              {plan.is_popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#3F6212] text-white text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full">
                  {plan.badge || 'Most Popular'}
                </div>
              )}

              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-lg font-extrabold text-[#1A2E05]">
                    {plan.name}
                  </CardTitle>
                  {isCurrent && (
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                      Current
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs">{plan.description}</CardDescription>

                <div className="mt-3 p-3.5 rounded-2xl bg-[#FFF8EC] border border-[#E3E7DF]/70">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-[#1A2E05]">
                      ₹{(billingCycle === 'yearly' ? yearlyRate : monthly).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[#656D5E]">/ month</span>
                  </div>
                  {billingCycle === 'yearly' && (
                    <div className="flex items-center justify-between text-[11px] text-[#656D5E] mt-1">
                      <span>Billed ₹{payableAmount.toLocaleString('en-IN')} / year</span>
                      {discountPct > 0 && (
                        <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                          Save {discountPct}%
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  {(plan.features || []).map((feat, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-zinc-700">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={() => handlePayWithRazorpay(plan)}
                  disabled={payingPlanId !== null}
                  className={`w-full font-bold text-xs py-5 rounded-xl ${
                    plan.is_popular || isCurrent
                      ? 'bg-[#3F6212] hover:bg-[#631c22] text-white'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                  }`}
                >
                  {payingPlanId === plan.id ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                      Opening Razorpay...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-1.5" />
                      {isCurrent
                        ? `Renew ₹${payableAmount.toLocaleString('en-IN')}`
                        : `Pay ₹${payableAmount.toLocaleString('en-IN')} with Razorpay`}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Payment History */}
      <Card className="border-[#E3E7DF] bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#3F6212]" />
            Subscription Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4 text-center">
              No Razorpay subscription payments recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#E3E7DF] text-[#656D5E] uppercase text-[10px]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Plan</th>
                    <th className="py-2 pr-3">Cycle</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Payment ID</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 text-[#656D5E]">
                        {new Date(p.paid_at || p.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-2.5 pr-3 font-bold uppercase text-[#1A2E05]">{p.plan_id}</td>
                      <td className="py-2.5 pr-3 capitalize text-[#656D5E]">{p.billing_cycle}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#1A2E05]">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[#656D5E]">
                        {p.razorpay_payment_id || p.razorpay_order_id}
                      </td>
                      <td className="py-2.5">
                        <Badge
                          className={
                            p.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : p.status === 'failed'
                              ? 'bg-red-100 text-red-700 border-red-200'
                              : 'bg-[#ECFCCB] text-[#3F6212] border-[#E3E7DF]'
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
