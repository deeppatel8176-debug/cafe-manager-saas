'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Loader2, CheckCircle2, Coffee } from 'lucide-react';
import { forgotPasswordAction } from '../actions';

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await forgotPasswordAction(new FormData(e.currentTarget));

    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setSuccess(result.message || 'Email sent!');
    }
    setLoading(false);
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-[#E3E7DF] overflow-hidden">
        <div className="bg-gradient-to-br from-amber-600 to-orange-600 px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Reset Password</h1>
          <p className="text-[#ECFCCB] text-sm mt-1">We'll email you a reset link</p>
        </div>

        <div className="px-8 py-7">
          {success ? (
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                </div>
              </div>
              <p className="text-zinc-700 font-medium">{success}</p>
              <p className="text-[#656D5E] text-sm">Check your inbox and follow the link to reset your password.</p>
              <Link href="/login" className="inline-flex items-center gap-2 text-[#3F6212] font-semibold hover:text-[#1A2E05] text-sm">
                <ArrowLeft className="w-4 h-4" /> Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 tracking-wide">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="owner@mycafe.in"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : 'Send Reset Link'}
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
