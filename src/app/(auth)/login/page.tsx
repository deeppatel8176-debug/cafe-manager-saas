'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { loginAction } from '../actions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  // Clear any leftover tenant data from previous sessions
  React.useEffect(() => {
    try {
      const search = window.location.search || '';
      const hash = window.location.hash || '';
      const isOAuthCallback = search.includes('redirectTo=%2Fauth%2Fcallback') || search.includes('redirectTo=/auth/callback');
      const isPasswordReset =
        hash.includes('type=magiclink') ||
        hash.includes('type=recovery') ||
        search.includes('type=magiclink') ||
        search.includes('type=recovery') ||
        localStorage.getItem('cafesync_pending_reset') === '1';

      if (isOAuthCallback) {
        window.location.replace(`/auth/callback${search}${hash}`);
        return;
      }

      if (
        isPasswordReset &&
        (hash.includes('access_token=') || search.includes('code=') || search.includes('token_hash='))
      ) {
        window.location.replace(`/reset-password${search}${hash}`);
        return;
      }

      if (new URLSearchParams(search).get('reset') === '1') {
        setResetSuccess(true);
      }
      if (new URLSearchParams(search).get('suspended') === '1') {
        setError('Your cafe account has been suspended by the administrator. Please contact support to reactivate.');
      }
      if (new URLSearchParams(search).get('deleted') === '1') {
        setError('Your cafe account was removed by the administrator. Please register or contact support.');
      }
      localStorage.removeItem('saas-cafe-management-store-v2');
      localStorage.removeItem('saas-cafe-auth-session-v2');
      localStorage.removeItem('petpooja-cart-store-v2');
      localStorage.removeItem('tenant_plan');
    } catch {}
  }, []);

  async function handleGoogleLogin() {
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
        setError(oauthError.message || 'Could not start Google sign-in.');
        setGoogleLoading(false);
      }
    } catch {
      setError('Failed to connect to Google sign-in.');
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      localStorage.removeItem('saas-cafe-management-store-v2');
      localStorage.removeItem('saas-cafe-auth-session-v2');
      localStorage.removeItem('petpooja-cart-store-v2');
      localStorage.removeItem('tenant_plan');
    } catch {}

    const formData = new FormData(e.currentTarget);
    const result = await loginAction(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="bg-white rounded-3xl shadow-xl shadow-amber-950/5 border border-[#E3E7DF]/70 p-7 sm:p-8 space-y-6">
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
              Welcome back
            </h1>
            <p className="text-xs text-[#656D5E] mt-1">
              Sign in to your <span className="font-semibold text-zinc-700">CafeSync</span> dashboard
            </p>
          </div>
        </div>

        {resetSuccess && (
          <div className="bg-[#ECFCCB] border border-[#D9F99D] rounded-xl px-4 py-3 text-sm text-[#3F6212] font-medium mb-4">
            Password updated successfully! Please sign in with your new password.
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 text-xs text-red-700 font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Google Login Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="w-full py-2.5 px-4 rounded-xl border border-[#E3E7DF] bg-white hover:bg-[#FFF8EC] text-zinc-800 text-xs font-bold flex items-center justify-center gap-2.5 transition-all shadow-2xs cursor-pointer disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#656D5E]" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[#E3E7DF]" />
          <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            or sign in with email
          </span>
          <div className="flex-grow border-t border-[#E3E7DF]" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 block">
              Username or Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="email"
                type="text"
                required
                autoComplete="off"
                placeholder="owner@mycafe.in"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#FFF8EC]/70 text-sm text-[#1A2E05] placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7A242B]/15 focus:border-[#3F6212] transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700">Password</label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#3F6212] hover:underline font-semibold"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#FFF8EC]/70 text-sm text-[#1A2E05] placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#7A242B]/15 focus:border-[#3F6212] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#656D5E]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full bg-[#3F6212] hover:bg-[#365314] text-white font-bold text-sm py-3 rounded-xl transition-all shadow-md shadow-black/5 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-1"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-[#656D5E] pt-1">
          New cafe?{' '}
          <Link href="/register" className="text-[#3F6212] font-bold hover:underline">
            Create your account
          </Link>
        </p>
      </div>

      <p className="text-center text-[11px] text-zinc-400 mt-5">
        © {new Date().getFullYear()} CafeSync SaaS. All rights reserved.
      </p>
    </div>
  );
}
