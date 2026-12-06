'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, KeyRound, ArrowLeft, Loader2, CheckCircle2, Coffee } from 'lucide-react';
import { forgotPasswordAction } from '../actions';
import { supabase } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [error, setError] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [otp, setOtp] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await forgotPasswordAction(new FormData(e.currentTarget));

    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setSentEmail(result.email || '');
      setSuccessMsg(result.message || 'Verification email sent!');
    }
    setLoading(false);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !sentEmail || !otp.trim()) return;
    setVerifyingOtp(true);
    setError('');

    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: sentEmail,
        token: otp.trim(),
        type: 'email',
      });
      if (verifyErr || !data?.session?.access_token) {
        setError(verifyErr?.message || 'Invalid or expired 6-digit code. Please check your email.');
        setVerifyingOtp(false);
        return;
      }
      router.push('/reset-password');
    } catch {
      setError('Failed to verify code. Please try again.');
      setVerifyingOtp(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-3xl shadow-xl border border-[#E3E7DF] overflow-hidden">
        <div className="bg-[#3F6212] px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center border border-white/25">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Reset Password</h1>
          <p className="text-[#ECFCCB] text-sm mt-1">We&apos;ll send a verification email to your inbox</p>
        </div>

        <div className="px-8 py-7">
          {sentEmail ? (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-[#ECFCCB] flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7 text-[#3F6212]" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-[#1A2E05]">{successMsg}</p>
                <p className="text-xs text-[#656D5E]">
                  Click the link in your email, or enter the 6-digit verification code below:
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit code from email"
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm font-mono tracking-widest text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifyingOtp || otp.trim().length < 6}
                  className="w-full bg-[#3F6212] hover:bg-[#365314] text-white font-semibold py-3 rounded-xl transition-all shadow-sm disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {verifyingOtp ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying Code...</> : 'Verify Code & Continue'}
                </button>
              </form>

              <div className="text-center pt-1">
                <Link href="/login" className="inline-flex items-center gap-2 text-[#3F6212] font-semibold hover:text-[#1A2E05] text-xs">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#1A2E05] tracking-wide">Registered Email Address *</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="owner@mycafe.in"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#3F6212] hover:bg-[#365314] text-white font-semibold py-3 rounded-xl transition-all shadow-sm disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending Email...</> : 'Send Verification Email'}
              </button>

              <div className="text-center">
                <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-[#656D5E] hover:text-[#3F6212]">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
