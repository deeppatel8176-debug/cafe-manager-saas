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
  ShoppingBag,
  IndianRupee,
} from 'lucide-react';
import { getPlatformOverview } from './actions';

export default async function AdminDashboardPage() {
  const { metrics, tenants } = await getPlatformOverview();

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-950">SaaS Platform Overview</h1>
          <p className="text-xs text-zinc-600 mt-0.5">Live monitoring of tenant instances, MRR, and cafe accounts</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/pricing"
            className="px-4 py-2.5 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-700" />
            <span>Manage Pricing</span>
          </Link>
          <Link
            href="/admin/tenants"
            className="px-4 py-2.5 rounded-xl bg-[#7A242B] hover:bg-[#631D23] text-white text-xs font-bold shadow-md shadow-amber-950/15 transition-all flex items-center gap-1.5"
          >
            <span>Manage All Tenants</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tenants */}
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Total Cafes</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-zinc-950">{metrics.totalTenants}</span>
            <span className="text-xs font-bold text-emerald-600 flex items-center">
              Live tenants
            </span>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Active Paid</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-zinc-950">{metrics.activeSubscriptions}</span>
            <span className="text-xs font-semibold text-zinc-500">subscribers</span>
          </div>
        </div>

        {/* Free Trials */}
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Free Trials</span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-900 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-zinc-950">{metrics.trialingTenants}</span>
            <span className="text-xs font-semibold text-amber-800">14-day trials</span>
          </div>
        </div>

        {/* Estimated MRR */}
        <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Platform MRR</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-zinc-950">₹{metrics.monthlyRecurringRevenue.toLocaleString('en-IN')}</span>
            <span className="text-xs font-semibold text-zinc-500">/ month</span>
          </div>
        </div>
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50/50 to-orange-50/30 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Total Cafe Orders Processed</span>
            <h3 className="text-2xl font-black text-zinc-950 mt-1">{metrics.totalOrdersPlaced || 0} Orders</h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Aggregated across all active cafe POS terminals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-r from-emerald-50/50 to-teal-50/30 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Total Cafe Gross Volume</span>
            <h3 className="text-2xl font-black text-emerald-800 mt-1">₹{(metrics.totalSystemRevenue || 0).toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Cumulative billing settled by cafe tenants</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Recent Tenants Table */}
      <div className="rounded-2xl border border-amber-200/80 bg-white overflow-hidden shadow-xs">
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div>
            <h2 className="text-sm font-bold text-zinc-950">Registered Cafe Tenants</h2>
            <p className="text-xs text-zinc-500">Live cafe instances running in cloud database</p>
          </div>
          <Link
            href="/admin/tenants"
            className="text-xs font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1"
          >
            <span>View & Manage All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider text-[10px] font-bold border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4">Cafe / Outlet</th>
                <th className="py-3 px-4">Owner Contact</th>
                <th className="py-3 px-4">Tables & Activity</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Plan Expiry (Date & Time)</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {tenants.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-zinc-400 text-xs">
                    No cafe tenants found in database.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => {
                  const expiryDate = t.trial_ends_at ? new Date(t.trial_ends_at) : null;
                  const isExpired = expiryDate ? expiryDate.getTime() < Date.now() : false;

                  return (
                    <tr key={t.id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-zinc-950">{t.name}</div>
                        <div className="text-[11px] text-zinc-500 font-mono">slug: /{t.slug}</div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-700">
                        <div className="font-semibold text-zinc-900">{t.owner?.full_name || 'Cafe Owner'}</div>
                        <div className="text-[11px] text-zinc-500">{t.contact_phone || t.owner?.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-600">
                        <div className="font-semibold text-zinc-900">{t.total_tables || 0} Tables configured</div>
                        <div className="text-[11px] text-zinc-500">{t.total_orders || 0} Orders (₹{(t.total_revenue || 0).toLocaleString('en-IN')})</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide ${
                            t.plan === 'enterprise'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : t.plan === 'pro'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : t.plan === 'starter'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-zinc-100 text-zinc-800 border border-zinc-200'
                          }`}
                        >
                          {t.plan}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            t.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${t.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          {t.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {expiryDate ? (
                          <div>
                            <div className={`font-bold text-xs ${isExpired ? 'text-rose-600' : 'text-zinc-900'}`}>
                              {expiryDate.toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-700 shrink-0" />
                              <span>
                                {expiryDate.toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true,
                                })}
                              </span>
                              {isExpired && (
                                <span className="text-[10px] bg-rose-100 text-rose-700 px-1 rounded font-bold">
                                  Expired
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-zinc-400 text-xs">No Expiry Set</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-500">
                        <div>
                          {new Date(t.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono">
                          {new Date(t.created_at).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href="/admin/tenants"
                          className="text-xs text-amber-800 hover:text-amber-950 font-bold"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
