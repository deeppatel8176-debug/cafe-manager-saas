'use client';

import React, { useState } from 'react';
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
  Menu,
  X,
} from 'lucide-react';
import { adminLogoutAction, openDemoPosAction } from '@/app/(auth)/actions';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Render /admin/login standalone without the authenticated Super Admin sidebar
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const navLinks = [
    { href: '/admin', label: 'Platform Overview', icon: BarChart3 },
    { href: '/admin/tenants', label: 'Tenant Management', icon: Building2 },
    { href: '/admin/pricing', label: 'Pricing & Plans', icon: CreditCard },
    { href: '/admin/billing', label: 'Billing & Revenue', icon: IndianRupee },
    { href: '/admin/notifications', label: 'Notifications', icon: Megaphone },
    { href: '/admin/settings', label: 'Support & Settings', icon: Settings },
  ];

  return (
    <div className="flex flex-col md:flex-row min-h-screen w-full bg-[#F7F8F5] text-[#1A2E05]">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white border-b border-[#E3E7DF] px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-[#4D5547] hover:bg-[#F7F8F5] hover:text-[#1A2E05]"
            aria-label="Open Admin Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="h-7 w-7 rounded-lg bg-[#3F6212] flex items-center justify-center">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-sm text-[#1A2E05]">SuperAdmin</span>
          <span className="text-[9px] bg-[#ECFCCB] text-[#3F6212] border border-[#D9F99D] px-1.5 py-0.5 rounded font-mono font-bold">
            SAAS
          </span>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-xs"
          aria-hidden="true"
        />
      )}

      {/* Super Admin Minimal Sidebar (Desktop fixed, Mobile slide-over) */}
      <aside
        className={`bg-white border-r border-[#E3E7DF] flex flex-col justify-between p-4 select-none transition-transform duration-200 ease-in-out ${
          mobileMenuOpen
            ? 'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] translate-x-0 shadow-xl'
            : 'hidden md:flex md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen'
        }`}
      >
        <div className="space-y-6 overflow-y-auto">
          {/* Logo / Brand */}
          <div className="flex items-center justify-between px-2 py-3 border-b border-[#E3E7DF]">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#3F6212] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight text-[#1A2E05] flex items-center gap-1.5">
                  SuperAdmin{' '}
                  <span className="text-[10px] bg-[#ECFCCB] text-[#3F6212] border border-[#D9F99D] px-1.5 py-0.5 rounded font-mono font-bold">
                    SAAS
                  </span>
                </div>
                <p className="text-[11px] text-[#656D5E]">Platform Control Hub</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[#656D5E] hover:bg-[#F7F8F5]"
              aria-label="Close Admin Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                      : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#3F6212] shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <form action={openDemoPosAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#656D5E] hover:bg-[#ECFCCB]/60 hover:text-[#3F6212] transition-colors cursor-pointer"
              >
                <Coffee className="w-4 h-4 text-[#3F6212] shrink-0" />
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
      <main className="flex-1 min-w-0 overflow-y-auto bg-[#F7F8F5] p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
