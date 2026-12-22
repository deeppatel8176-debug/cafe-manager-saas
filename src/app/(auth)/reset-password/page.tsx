'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Eye, EyeOff, Loader2, Coffee, ArrowLeft } from 'lucide-react';
import { resetPasswordAction } from '../actions';
import { supabase } from '@/lib/supabase/client';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const hmacToken = searchParams.get('token') || '';
  const code = searchParams.get('code') || '';
  const tokenHash = searchParams.get('token_hash') || '';
  const otpType = (searchParams.get('type') || 'magiclink') as 'magiclink' | 'recovery' | 'email';

  const [accessToken, setAccessToken] = useState('');
  const [checkingSession, setCheckingSession] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function resolveVerifiedSession() {
      try {
        try {
          localStorage.removeItem('cafesync_pending_reset');
        } catch {}

        if (hmacToken) {
          setCheckingSession(false);
          return;
        }

        // Check URL hash directly (#access_token=...&type=magiclink/recovery)
        if (typeof window !== 'undefined' && window.location.hash) {
          const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
          const hashAccess = hashParams.get('access_token');
          if (hashAccess) {
            setAccessToken(hashAccess);
            setCheckingSession(false);
            return;
          }
        }

        if (supabase) {
          if (tokenHash) {
            await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType }).catch(() => {});
          } else if (code) {
            await supabase.auth.exchangeCodeForSession(code).catch(() => {});
          }
          const { data } = await supabase.auth.getSession();
          if (data?.session?.access_token) {
            setAccessToken(data.session.access_token);
          }
        }
      } finally {
        setCheckingSession(false);
      }
    }
    resolveVerifiedSession();
  }, [hmacToken, code, tokenHash, otpType]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const password = formData.get('password') as string;
    const confirm = formData.get('confirm_password') as string;

    if (password !== confirm) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    const result = await resetPasswordAction(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  const isVerified = Boolean(accessToken || hmacToken);

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-3xl shadow-xl border border-[#E3E7DF] overflow-hidden">
        <div className="bg-[#3F6212] px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center border border-white/25">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Set New Password</h1>
          <p className="text-[#ECFCCB] text-sm mt-1">Choose a strong password (min 6 characters)</p>
        </div>

        {checkingSession ? (
          <div className="px-8 py-10 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#3F6212] mx-auto" />
            <p className="text-xs text-[#656D5E]">Verifying email reset session...</p>
          </div>
        ) : !isVerified ? (
          <div className="px-8 py-7 text-center space-y-4">
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              Email verification required. Please request a verification email first and click the link or enter the 6-digit code.
            </p>
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3F6212] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Go to Forgot Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-8 py-7 space-y-5">
            {accessToken && <input type="hidden" name="access_token" value={accessToken} />}
            {hmacToken && <input type="hidden" name="token" value={hmacToken} />}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1A2E05]">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#E3E7DF] bg-[#FFF8EC] text-sm text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1A2E05]">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  name="confirm_password"
                  type="password"
                  required
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#FFF8EC] text-sm text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#3F6212] hover:bg-[#365314] text-white font-semibold py-3 rounded-xl transition-all shadow-sm disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="text-xs text-[#656D5E]">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
