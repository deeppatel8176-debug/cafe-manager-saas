import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  Users,
  CreditCard,
  BarChart3,
  LogOut,
  Coffee,
  ExternalLink,
} from 'lucide-react';
import { adminLogoutAction } from '@/app/(auth)/actions';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-900 text-slate-100">
      {/* Super Admin Dark Cyber Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-950/80 backdrop-blur flex flex-col justify-between p-4">
        <div className="space-y-6">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3 px-2 py-3 border-b border-slate-800/80">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white flex items-center gap-1.5">
                SuperAdmin <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-mono">SAAS</span>
              </div>
              <p className="text-xs text-slate-400">Platform Control Hub</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-slate-800/60 transition-all hover:text-white"
            >
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <span>Platform Overview</span>
            </Link>

            <Link
              href="/admin/tenants"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800/60 transition-all hover:text-white"
            >
              <Building2 className="w-4 h-4 text-indigo-400" />
              <span>Tenant Management</span>
            </Link>

            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-400 hover:bg-slate-800/60 transition-all hover:text-amber-300"
            >
              <Coffee className="w-4 h-4 text-emerald-400" />
              <span>Go to POS App</span>
              <ExternalLink className="w-3 h-3 ml-auto opacity-70" />
            </Link>
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="border-t border-slate-800 pt-4 space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-white truncate">Platform Super Admin</p>
            <p className="text-[11px] text-slate-400 truncate">admin@cafemanager.io</p>
          </div>

          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900/60 hover:text-red-200 text-xs font-semibold transition-colors border border-red-800/40"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-slate-900 p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
