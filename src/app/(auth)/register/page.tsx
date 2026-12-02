'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Coffee, Mail, Lock, Eye, EyeOff, User, Phone, Store, Loader2, CheckCircle2 } from 'lucide-react';
import { registerAction } from '../actions';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [rzpOrderId, setRzpOrderId] = useState('');
  const [rzpPaymentId, setRzpPaymentId] = useState('');
  const [rzpSignature, setRzpSignature] = useState('');
  const [freeTrialEnabled, setFreeTrialEnabled] = useState<boolean>(true);

  // Clear any leftover tenant data from previous sessions
  React.useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const planParam = params.get('plan');
      if (planParam === 'starter' || planParam === 'pro' || planParam === 'enterprise') {
        setSelectedPlan(planParam);
      }
      if (params.get('cycle') === 'yearly') setBillingCycle('yearly');
      if (params.get('rzp_order_id')) setRzpOrderId(params.get('rzp_order_id') || '');
      if (params.get('rzp_payment_id')) setRzpPaymentId(params.get('rzp_payment_id') || '');
      if (params.get('rzp_signature')) setRzpSignature(params.get('rzp_signature') || '');

      fetch('/api/platform-settings', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (typeof d?.freeTrialEnabled === 'boolean') {
            setFreeTrialEnabled(d.freeTrialEnabled);
          }
        })
        .catch(() => {});

      localStorage.removeItem('saas-cafe-management-store-v2');
      localStorage.removeItem('saas-cafe-auth-session-v2');
      localStorage.removeItem('petpooja-cart-store-v2');
      localStorage.removeItem('tenant_plan');
    } catch {}
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      localStorage.removeItem('saas-cafe-management-store-v2');
      localStorage.removeItem('saas-cafe-auth-session-v2');
      localStorage.removeItem('petpooja-cart-store-v2');
      localStorage.removeItem('tenant_plan');
    } catch {}

    const formData = new FormData(e.currentTarget);

    // Validate passwords match
    const password = formData.get('password') as string;
    const confirm = formData.get('confirm_password') as string;
    if (password !== confirm) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    const result = await registerAction(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-amber-100/60 p-10 text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 mb-2">Account Created! 🎉</h2>
          <p className="text-zinc-500 text-sm mb-6">{success}</p>
          <Link
            href="/login"
            className="inline-block bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-amber-100/60 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-amber-600 to-orange-600 px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Start your free trial</h1>
          <p className="text-amber-100 text-sm mt-1">Setup your cafe in under 2 minutes</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4">
          <input type="hidden" name="plan" value={selectedPlan} />
          <input type="hidden" name="cycle" value={billingCycle} />
          <input type="hidden" name="rzp_order_id" value={rzpOrderId} />
          <input type="hidden" name="rzp_payment_id" value={rzpPaymentId} />
          <input type="hidden" name="rzp_signature" value={rzpSignature} />

          {rzpPaymentId ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs text-emerald-900 font-semibold flex items-center justify-between">
              <span>✅ Razorpay Payment Successful! Complete your cafe details below.</span>
              <span className="bg-emerald-700 text-white px-2 py-0.5 rounded-full text-[10px] uppercase">
                {selectedPlan}
              </span>
            </div>
          ) : !freeTrialEnabled ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-2">
              <span>14-Day Free Trial is OFF. Complete payment on Pricing first.</span>
              <Link href="/#pricing" className="bg-[#7A242B] text-white px-3 py-1.5 rounded-lg font-bold shrink-0">
                Pay & Select Plan
              </Link>
            </div>
          ) : null}

          {selectedPlan === 'enterprise' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-900 font-semibold flex items-center justify-between">
              <span>Selected Plan: Multi-Outlet Chain</span>
              <span className="bg-amber-700 text-white px-2 py-0.5 rounded-full text-[10px]">Up to 4 Outlets</span>
            </div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Row 1: Cafe Name & Full Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Cafe / Restaurant Name *</label>
              <div className="relative">
                <Store className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="cafe_name"
                  type="text"
                  required
                  placeholder="The Artisan Roastery"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Your Full Name *</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="full_name"
                  type="text"
                  required
                  placeholder="Ravi Sharma"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Phone & Username or Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Phone Number *</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="phone"
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Username or Email *</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="email"
                  type="text"
                  required
                  placeholder="vansh or owner@mycafe.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Password *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Min 6 chars"
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Confirm *</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="confirm_password"
                  type="password"
                  required
                  placeholder="Repeat"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || (!freeTrialEnabled && !rzpPaymentId)}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md shadow-amber-500/30 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : rzpPaymentId ? (
              '✅ Complete Registration & Launch POS'
            ) : (
              '🚀 Start Free Trial'
            )}
          </button>

          <p className="text-center text-sm text-zinc-500">
            Already have an account?{' '}
            <Link href="/login" className="text-amber-700 font-semibold hover:text-amber-900">
              Sign in
            </Link>
          </p>

          <p className="text-center text-[11px] text-zinc-400">
            By signing up you agree to our Terms & Privacy Policy
          </p>
        </form>
      </div>
    </div>
  );
}
