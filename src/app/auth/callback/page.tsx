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
        const search = window.location.search || '';
        const hash = window.location.hash || '';
        const isPendingReset = (() => {
          try {
            return localStorage.getItem('cafesync_pending_reset') === '1';
          } catch {
            return false;
          }
        })();

        if (
          isPendingReset ||
          hash.includes('type=magiclink') ||
          hash.includes('type=recovery') ||
          search.includes('type=magiclink') ||
          search.includes('type=recovery')
        ) {
          window.location.replace(`/reset-password${search}${hash}`);
          return;
        }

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
    <div className="min-h-screen bg-[#FFF8EC] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-[#E3E7DF]/70 p-8 max-w-sm w-full text-center space-y-4">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-[#1A2E05]">Google Sign-In</h2>
            <p className="text-xs text-red-600">{error}</p>
            <div className="flex gap-2 pt-2">
              <Link
                href="/login"
                className="flex-1 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-[#FFF8EC]"
              >
                Back to Login
              </Link>
              <Link
                href="/#pricing"
                className="flex-1 py-2.5 rounded-xl bg-[#3F6212] text-white text-xs font-bold hover:bg-[#631c22]"
              >
                View Plans
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 animate-spin text-[#3F6212] mx-auto" />
            <h2 className="text-base font-bold text-[#1A2E05]">Signing you in with Google...</h2>
            <p className="text-xs text-[#656D5E]">Connecting to your CafeSync workspace</p>
          </>
        )}
      </div>
    </div>
  );
}
