'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { adminLoginAction } from '@/app/(auth)/actions';

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await adminLoginAction(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <div className="min-h-screen bg-[#FFF8EC] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Soft Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#D9F99D]/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-64 h-64 bg-orange-200/30 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-tr from-[#3F6212] to-[#365314] shadow-xl shadow-black/5 mb-4">
            <ShieldCheck className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-black text-[#1A2E05] tracking-tight">Platform Admin</h1>
          <p className="text-xs text-[#656D5E] mt-1">Sign in to the Super Admin Control Hub</p>
          <span className="inline-block mt-2 text-[10px] font-mono font-bold bg-[#ECFCCB] text-[#1A2E05] px-2.5 py-0.5 rounded-full border border-[#D9F99D]">
            SUPER ADMIN ONLY
          </span>
        </div>

        {/* Card */}
        <div className="bg-white/95 border border-[#E3E7DF] rounded-3xl p-7 shadow-xl shadow-amber-950/5 backdrop-blur-sm">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl px-3 py-2.5 mb-4">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  name="email"
                  placeholder="admin@cafemanager.io"
                  required
                  disabled={isPending}
                  className="w-full pl-10 pr-3 py-2.5 bg-[#FFF8EC] border border-[#E3E7DF] rounded-xl text-xs text-[#1A2E05] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50 focus:border-amber-600 transition-all disabled:opacity-50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="••••••••"
                  required
                  disabled={isPending}
                  className="w-full pl-10 pr-10 py-2.5 bg-[#FFF8EC] border border-[#E3E7DF] rounded-xl text-xs text-[#1A2E05] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50 focus:border-amber-600 transition-all disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#656D5E] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3 px-4 bg-[#3F6212] hover:bg-[#631D23] text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-amber-950/20 disabled:opacity-60 disabled:cursor-not-allowed mt-2 flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating…</span>
                </>
              ) : (
                'Sign In to Admin Panel'
              )}
            </button>
          </form>
        </div>

        {/* Back link */}
        <p className="text-center mt-5 text-xs text-[#656D5E]">
          Not an admin?{' '}
          <Link href="/login" className="text-[#3F6212] hover:text-[#1A2E05] font-semibold underline underline-offset-2">
            Go to Cafe Login
          </Link>
        </p>
      </div>
    </div>
  );
}
