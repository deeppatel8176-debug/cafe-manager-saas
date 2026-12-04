'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  Building2,
  CreditCard,
  BarChart3,
  LogOut,
  Coffee,
  ExternalLink,
  IndianRupee,
  Megaphone,
  Settings,
} from 'lucide-react';
import { adminLogoutAction, openDemoPosAction } from '@/app/(auth)/actions';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Render /admin/login standalone without the authenticated Super Admin sidebar
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#FDFBF7] text-zinc-900">
      {/* Super Admin Cafe-Styled Sidebar */}
      <aside className="w-64 border-r border-amber-200/70 bg-white flex flex-col justify-between p-4 shadow-xs select-none">
        <div className="space-y-6">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3 px-2 py-3 border-b border-amber-100">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#7A242B] to-[#9E2E37] flex items-center justify-center shadow-md shadow-amber-950/15">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-zinc-950 flex items-center gap-1.5">
                SuperAdmin <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded font-mono font-bold">SAAS</span>
              </div>
              <p className="text-[11px] text-zinc-500">Platform Control Hub</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              href="/admin"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-amber-700" />
              <span>Platform Overview</span>
            </Link>

            <Link
              href="/admin/tenants"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin/tenants'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <Building2 className="w-4 h-4 text-amber-700" />
              <span>Tenant Management</span>
            </Link>

            <Link
              href="/admin/pricing"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin/pricing'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <CreditCard className="w-4 h-4 text-amber-700" />
              <span>Pricing & Plans</span>
            </Link>

            <Link
              href="/admin/billing"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin/billing'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <IndianRupee className="w-4 h-4 text-amber-700" />
              <span>Billing & Revenue</span>
            </Link>

            <Link
              href="/admin/notifications"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin/notifications'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <Megaphone className="w-4 h-4 text-amber-700" />
              <span>Notifications</span>
            </Link>

            <Link
              href="/admin/settings"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs ${
                pathname === '/admin/settings'
                  ? 'bg-amber-50 text-amber-950 border border-amber-200/80'
                  : 'text-zinc-700 hover:bg-amber-50/80 hover:text-amber-950'
              }`}
            >
              <Settings className="w-4 h-4 text-amber-700" />
              <span>Support &amp; Settings</span>
            </Link>

            <form action={openDemoPosAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-emerald-50 hover:text-emerald-900 transition-all cursor-pointer"
              >
                <Coffee className="w-4 h-4 text-emerald-600" />
                <span>Go to POS App (Demo)</span>
                <ExternalLink className="w-3 h-3 ml-auto opacity-70" />
              </button>
            </form>
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="border-t border-amber-100 pt-4 space-y-3">
          <div className="px-2">
            <p className="text-xs font-bold text-zinc-900 truncate">Platform Super Admin</p>
            <p className="text-[11px] text-zinc-500 truncate font-mono">admin@cafemanager.io</p>
          </div>

          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#FDFBF7] p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
