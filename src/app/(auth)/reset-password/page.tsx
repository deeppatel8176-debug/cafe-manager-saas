'use client';

import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2, Coffee } from 'lucide-react';
import { resetPasswordAction } from '../actions';

export default function ResetPasswordPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  return (
    <div className="w-full max-w-md">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-amber-200/40 border border-[#E3E7DF] overflow-hidden">
        <div className="bg-gradient-to-br from-amber-600 to-orange-600 px-8 py-7 text-white text-center">
          <div className="flex items-center justify-center mb-2">
            <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30">
              <Coffee className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Set New Password</h1>
          <p className="text-[#ECFCCB] text-sm mt-1">Choose a strong password</p>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-7 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Min 6 characters"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                name="confirm_password"
                type="password"
                required
                placeholder="Repeat password"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6212] focus:border-transparent"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
