'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Loader2, CheckCircle2, Coffee } from 'lucide-react';
import { forgotPasswordAction } from '../actions';

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await forgotPasswordAction(new FormData(e.currentTarget));

    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      try {
        localStorage.setItem('cafesync_pending_reset', '1');
      } catch {}
      setSentEmail(result.email || '');
      setSuccessMsg(result.message || 'Verification email sent!');
    }
    setLoading(false);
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
          <p className="text-[#ECFCCB] text-sm mt-1">We&apos;ll send a verification link to your inbox</p>
        </div>

        <div className="px-8 py-7">
          {sentEmail ? (
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-[#ECFCCB] flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-[#3F6212]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-[#1A2E05]">
                  Verification link sent to <span className="text-[#3F6212]">{sentEmail}</span>
                </p>
                <p className="text-xs text-[#656D5E] leading-relaxed">
                  Open the email (&quot;Your sign-in link&quot;) in your inbox or spam folder and click the <strong>Sign in</strong> link to set your new password.
                </p>
              </div>
              <div className="pt-2">
                <Link href="/login" className="inline-flex items-center gap-2 text-[#3F6212] font-semibold hover:text-[#1A2E05] text-sm">
                  <ArrowLeft className="w-4 h-4" /> Back to Login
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
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#FFF8EC] text-sm text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#3F6212] hover:bg-[#365314] text-white font-semibold py-3 rounded-xl transition-all shadow-sm disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending Email...</> : 'Send Verification Link'}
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
