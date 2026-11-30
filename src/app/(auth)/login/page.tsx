'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Coffee, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginAction } from '../actions';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Clear any leftover tenant data from previous sessions
  React.useEffect(() => {
    try {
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
    // On success, server redirects to /dashboard
  }

  return (
    <div className="w-full max-w-md">
      {/* Card */}
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-amber-100/60 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-amber-600 to-orange-600 px-8 py-8 text-white text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-amber-100 text-sm mt-1">Sign in to your cafe dashboard</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-7 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Username or Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 tracking-wide">Username or Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="email"
                type="text"
                required
                placeholder="vansh or owner@mycafe.in"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 tracking-wide">Password</label>
              <Link href="/forgot-password" className="text-xs text-amber-600 hover:text-amber-800 font-medium">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md shadow-amber-500/30 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In to Dashboard'
            )}
          </button>

          {/* Register Link */}
          <p className="text-center text-sm text-zinc-500">
            New cafe?{' '}
            <Link href="/register" className="text-amber-700 font-semibold hover:text-amber-900">
              Create your account
            </Link>
          </p>
        </form>
      </div>

      <p className="text-center text-xs text-zinc-400 mt-5">
        © {new Date().getFullYear()} Cafe OS SaaS. All rights reserved.
      </p>
    </div>
  );
}
