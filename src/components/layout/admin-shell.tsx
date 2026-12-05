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
    <div className="flex min-h-screen bg-[#F7F8F5] text-[#1A2E05]">
      {/* Super Admin Minimal Sidebar */}
      <aside className="w-64 border-r border-[#E3E7DF] bg-white flex flex-col justify-between p-4 select-none">
        <div className="space-y-6">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3 px-2 py-3 border-b border-[#E3E7DF]">
            <div className="h-10 w-10 rounded-xl bg-[#3F6212] flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-[#1A2E05] flex items-center gap-1.5">
                SuperAdmin <span className="text-[10px] bg-[#ECFCCB] text-[#3F6212] border border-[#D9F99D] px-1.5 py-0.5 rounded font-mono font-bold">SAAS</span>
              </div>
              <p className="text-[11px] text-[#656D5E]">Platform Control Hub</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              href="/admin"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-[#3F6212]" />
              <span>Platform Overview</span>
            </Link>

            <Link
              href="/admin/tenants"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin/tenants'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#3F6212]" />
              <span>Tenant Management</span>
            </Link>

            <Link
              href="/admin/pricing"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin/pricing'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <CreditCard className="w-4 h-4 text-[#3F6212]" />
              <span>Pricing & Plans</span>
            </Link>

            <Link
              href="/admin/billing"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin/billing'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <IndianRupee className="w-4 h-4 text-[#3F6212]" />
              <span>Billing & Revenue</span>
            </Link>

            <Link
              href="/admin/notifications"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin/notifications'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <Megaphone className="w-4 h-4 text-[#3F6212]" />
              <span>Notifications</span>
            </Link>

            <Link
              href="/admin/settings"
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                pathname === '/admin/settings'
                  ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              }`}
            >
              <Settings className="w-4 h-4 text-[#3F6212]" />
              <span>Support &amp; Settings</span>
            </Link>

            <form action={openDemoPosAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#656D5E] hover:bg-[#ECFCCB]/60 hover:text-[#3F6212] transition-colors cursor-pointer"
              >
                <Coffee className="w-4 h-4 text-[#3F6212]" />
                <span>Go to POS App (Demo)</span>
                <ExternalLink className="w-3 h-3 ml-auto opacity-70" />
              </button>
            </form>
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="border-t border-[#E3E7DF] pt-4 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-[#1A2E05] truncate">Platform Super Admin</p>
            <p className="text-[11px] text-[#656D5E] truncate font-mono">admin@cafemanager.io</p>
          </div>

          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#F7F8F5] p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
