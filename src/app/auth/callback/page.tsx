'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, AlertCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export default function AuthCallbackPage() {
  const [error, setError] = useState('');

  useEffect(() => {
    async function finishGoogleLogin() {
      try {
        if (!isSupabaseConfigured() || !supabase) {
          setError('Google Login is not configured.');
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }

        const { data } = await supabase.auth.getSession();
        const accessToken = data?.session?.access_token;

        if (!accessToken) {
          setError('Could not retrieve Google session. Please try again.');
          return;
        }

        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ access_token: accessToken }),
        });

        const result = await res.json();
        if (!res.ok) {
          setError(result.error || 'Google sign-in failed.');
          return;
        }

        try {
          localStorage.removeItem('saas-cafe-management-store-v2');
          localStorage.removeItem('saas-cafe-auth-session-v2');
          localStorage.removeItem('petpooja-cart-store-v2');
          localStorage.removeItem('tenant_plan');
        } catch {}

        window.location.href = result.redirect || '/dashboard';
      } catch {
        setError('Unexpected error during Google sign-in.');
      }
    }

    finishGoogleLogin();
  }, []);

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-amber-200/70 p-8 max-w-sm w-full text-center space-y-4">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-zinc-900">Google Sign-In</h2>
            <p className="text-xs text-red-600">{error}</p>
            <div className="flex gap-2 pt-2">
              <Link
                href="/login"
                className="flex-1 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                Back to Login
              </Link>
              <Link
                href="/#pricing"
                className="flex-1 py-2.5 rounded-xl bg-[#7A242B] text-white text-xs font-bold hover:bg-[#631c22]"
              >
                View Plans
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 animate-spin text-[#7A242B] mx-auto" />
            <h2 className="text-base font-bold text-zinc-900">Signing you in with Google...</h2>
            <p className="text-xs text-zinc-500">Connecting to your Cafe OS workspace</p>
          </>
        )}
      </div>
    </div>
  );
}
