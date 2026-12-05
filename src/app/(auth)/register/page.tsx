'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, User, Phone, Store, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import { registerAction } from '../actions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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

  async function handleGoogleSignUp() {
    setError('');
    if (!isSupabaseConfigured() || !supabase) {
      setError('Google Login is not configured.');
      return;
    }
    setGoogleLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthError) {
        setError(oauthError.message || 'Could not start Google sign-up.');
        setGoogleLoading(false);
      }
    } catch {
      setError('Failed to connect to Google sign-up.');
      setGoogleLoading(false);
    }
  }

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
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-[#E3E7DF] p-10 text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-[#1A2E05] mb-2">Account Created! 🎉</h2>
          <p className="text-[#656D5E] text-sm mb-6">{success}</p>
          <Link
            href="/login"
            className="inline-block bg-[#3F6212] hover:bg-[#365314] text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl">
      <div className="bg-white rounded-3xl shadow-xl shadow-amber-950/5 border border-[#E3E7DF]/70 p-7 sm:p-8 space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center justify-center">
            <img
              src="/icon.png"
              alt="CafeSync"
              className="h-14 w-14 rounded-full shadow-sm"
            />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1A2E05]">
              {rzpPaymentId
                ? 'Activate your CafeSync account'
                : freeTrialEnabled
                ? 'Start your 14-day free trial'
                : 'Create your CafeSync account'}
            </h1>
            <p className="text-xs text-[#656D5E] mt-1">
              Setup your cafe POS, tables &amp; menu in under 2 minutes
            </p>
          </div>
        </div>

        {/* Google Sign Up (when 14-Day Free Trial is ON) */}
        {freeTrialEnabled && !rzpPaymentId && (
          <>
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={googleLoading || loading}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E3E7DF] bg-white hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold flex items-center justify-center gap-2.5 transition-all shadow-2xs cursor-pointer disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#656D5E]" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              <span>{googleLoading ? 'Connecting to Google...' : 'Sign up with Google'}</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[#E3E7DF]" />
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                or register with email
              </span>
              <div className="flex-grow border-t border-[#E3E7DF]" />
            </div>
          </>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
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
              <Link href="/#pricing" className="bg-[#3F6212] text-white px-3 py-1.5 rounded-lg font-bold shrink-0">
                Pay & Select Plan
              </Link>
            </div>
          ) : null}

          {selectedPlan === 'enterprise' && (
            <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl px-4 py-2.5 text-xs text-[#1A2E05] font-semibold flex items-center justify-between">
              <span>Selected Plan: Multi-Outlet Chain</span>
              <span className="bg-[#365314] text-white px-2 py-0.5 rounded-full text-[10px]">Up to 4 Outlets</span>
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
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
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
                  placeholder="Owner Name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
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
                  placeholder="+91 9999999999"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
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
                  placeholder="owner@mycafe.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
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
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#656D5E]"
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
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || googleLoading || (!freeTrialEnabled && !rzpPaymentId)}
            className="w-full bg-[#3F6212] hover:bg-[#631D23] text-white font-bold text-sm py-3 rounded-xl transition-all shadow-md shadow-black/5 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : rzpPaymentId ? (
              <>
                <span>Complete Registration &amp; Launch POS</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Start 14-Day Free Trial</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-[#656D5E]">
            Already have an account?{' '}
            <Link href="/login" className="text-[#3F6212] font-bold hover:underline">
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
