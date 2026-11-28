import React from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  CreditCard,
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { getPlatformOverview } from './actions';

export default async function AdminDashboardPage() {
  const { metrics, tenants } = await getPlatformOverview();

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">SaaS Platform Overview</h1>
          <p className="text-sm text-slate-400">Live monitoring of tenant instances, MRR, and cafe accounts</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/tenants"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all flex items-center gap-1.5"
          >
            <span>Manage All Tenants</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tenants */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Cafes</span>
            <Building2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{metrics.totalTenants}</span>
            <span className="text-xs font-medium text-emerald-400 flex items-center">
              +12% this mo
            </span>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Active Paid</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{metrics.activeSubscriptions}</span>
            <span className="text-xs text-slate-400">subscribers</span>
          </div>
        </div>

        {/* Trialing */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Free Trials</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{metrics.trialingTenants}</span>
            <span className="text-xs text-amber-400">14-day trials</span>
          </div>
        </div>

        {/* MRR */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Current MRR</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">₹{metrics.monthlyRecurringRevenue.toLocaleString('en-IN')}</span>
            <span className="text-xs text-slate-400">/ month</span>
          </div>
        </div>
      </div>

      {/* Recent Tenants Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Registered Cafe Tenants</h2>
            <p className="text-xs text-slate-400">Recently onboarded cafes and subscriptions</p>
          </div>
          <Link
            href="/admin/tenants"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            View all &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Cafe / Outlet</th>
                <th className="py-3 px-4">Owner Contact</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-white">{t.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">slug: {t.slug}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    <div>{t.owner?.full_name || 'Staff Admin'}</div>
                    <div className="text-[11px] text-slate-400">{t.contact_phone || t.owner?.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wide ${
                        t.plan === 'enterprise'
                          ? 'bg-purple-900/50 text-purple-300 border border-purple-700/50'
                          : t.plan === 'pro'
                          ? 'bg-indigo-900/50 text-indigo-300 border border-indigo-700/50'
                          : t.plan === 'starter'
                          ? 'bg-blue-900/50 text-blue-300 border border-blue-700/50'
                          : 'bg-amber-900/50 text-amber-300 border border-amber-700/50'
                      }`}
                    >
                      {t.plan}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        t.is_active
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                          : 'bg-rose-950 text-rose-400 border border-rose-800/50'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${t.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {t.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    {new Date(t.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href="/admin/tenants"
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
