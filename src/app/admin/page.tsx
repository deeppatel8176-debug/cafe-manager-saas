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
  MessageSquare,
} from 'lucide-react';
import { getPlatformOverview, getSupportInquiries } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const [{ metrics, tenants }, inquiries] = await Promise.all([
    getPlatformOverview(),
    getSupportInquiries(),
  ]);

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">SaaS Platform Overview</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">Live monitoring of tenant instances, MRR, and cafe accounts</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/pricing"
            className="px-4 py-2.5 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5 text-[#3F6212]" />
            <span>Manage Pricing</span>
          </Link>
          <Link
            href="/admin/tenants"
            className="px-4 py-2.5 rounded-xl bg-[#3F6212] hover:bg-[#631D23] text-white text-xs font-bold shadow-md shadow-black/5 transition-all flex items-center gap-1.5"
          >
            <span>Manage All Tenants</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tenants */}
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Total Cafes</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFCCB] text-[#1A2E05] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#1A2E05]">{metrics.totalTenants}</span>
            <span className="text-xs font-bold text-emerald-600 flex items-center">
              Live tenants
            </span>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Active Paid</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#1A2E05]">{metrics.activeSubscriptions}</span>
            <span className="text-xs font-semibold text-[#656D5E]">subscribers</span>
          </div>
        </div>

        {/* Free Trials */}
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Free Trials</span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-[#1A2E05] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#1A2E05]">{metrics.trialingTenants}</span>
            <span className="text-xs font-semibold text-[#3F6212]">7-day trials</span>
          </div>
        </div>

        {/* Estimated MRR */}
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Platform MRR</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFCCB] text-[#1A2E05] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#1A2E05]">₹{metrics.monthlyRecurringRevenue.toLocaleString('en-IN')}</span>
            <span className="text-xs font-semibold text-[#656D5E]">/ month</span>
          </div>
        </div>
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E3E7DF]/70 bg-gradient-to-r from-amber-50/50 to-orange-50/30 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#656D5E] uppercase tracking-wider">Total Cafe Orders Processed</span>
            <h3 className="text-2xl font-black text-[#1A2E05] mt-1">{metrics.totalOrdersPlaced || 0} Orders</h3>
            <p className="text-[11px] text-[#656D5E] mt-0.5">Aggregated across all active cafe POS terminals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#D9F99D]/60 text-[#1A2E05] flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E7DF]/70 bg-gradient-to-r from-emerald-50/50 to-teal-50/30 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#656D5E] uppercase tracking-wider">Total Cafe Gross Volume</span>
            <h3 className="text-2xl font-black text-emerald-800 mt-1">₹{(metrics.totalSystemRevenue || 0).toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-[#656D5E] mt-0.5">Cumulative billing settled by cafe tenants</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Recent Tenants Table */}
      <div className="rounded-2xl border border-[#E3E7DF] bg-white overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E3E7DF] flex items-center justify-between bg-[#F7F8F5]/50">
          <div>
            <h2 className="text-sm font-bold text-[#1A2E05]">Registered Cafe Tenants</h2>
            <p className="text-xs text-[#656D5E]">Live cafe instances running in cloud database</p>
          </div>
          <Link
            href="/admin/tenants"
            className="text-xs font-bold text-[#3F6212] hover:text-[#1A2E05] flex items-center gap-1"
          >
            <span>View & Manage All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8F5] text-[#656D5E] uppercase tracking-wider text-[10px] font-bold border-b border-[#E3E7DF]">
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
                    <tr key={t.id} className="hover:bg-[#F7F8F5]/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#1A2E05]">{t.name}</div>
                        <div className="text-[11px] text-[#656D5E] font-mono">slug: /{t.slug}</div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-700">
                        <div className="font-semibold text-[#1A2E05]">{t.owner?.full_name || 'Cafe Owner'}</div>
                        <div className="text-[11px] text-[#656D5E]">{t.contact_phone || t.owner?.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#656D5E]">
                        <div className="font-semibold text-[#1A2E05]">{t.total_tables || 0} Tables configured</div>
                        <div className="text-[11px] text-[#656D5E]">{t.total_orders || 0} Orders (₹{(t.total_revenue || 0).toLocaleString('en-IN')})</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide ${
                            t.plan === 'enterprise'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : t.plan === 'pro'
                              ? 'bg-[#ECFCCB] text-[#1A2E05] border border-[#D9F99D]'
                              : t.plan === 'starter'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-zinc-100 text-zinc-800 border border-[#E3E7DF]'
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
                            <div className={`font-bold text-xs ${isExpired ? 'text-rose-600' : 'text-[#1A2E05]'}`}>
                              {expiryDate.toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-[11px] text-[#656D5E] font-mono flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#3F6212] shrink-0" />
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
                      <td className="py-3.5 px-4 text-[#656D5E]">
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
                          className="text-xs text-[#3F6212] hover:text-[#1A2E05] font-bold"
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

      {/* Contact Form Inquiries */}
      <div className="rounded-2xl border border-[#E3E7DF] bg-white overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E3E7DF] flex items-center justify-between bg-[#F7F8F5]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ECFCCB] text-[#1A2E05] flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1A2E05]">
                Contact Form Inquiries ({inquiries.length})
              </h2>
              <p className="text-xs text-[#656D5E]">
                Messages submitted from the public landing page contact form
              </p>
            </div>
          </div>
          <Link
            href="/admin/settings"
            className="text-xs font-bold text-[#3F6212] hover:text-[#1A2E05] flex items-center gap-1"
          >
            <span>Manage All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8F5] text-[#656D5E] uppercase tracking-wider text-[10px] font-bold border-b border-[#E3E7DF]">
              <tr>
                <th className="py-3 px-4">Name &amp; Cafe</th>
                <th className="py-3 px-4">Email / Phone</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4 text-right">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {inquiries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-zinc-400 text-xs">
                    No contact form inquiries received yet.
                  </td>
                </tr>
              ) : (
                inquiries.slice(0, 10).map((inq) => {
                  const isEmail = inq.contact.includes('@');
                  const dt = new Date(inq.created_at);
                  return (
                    <tr key={inq.id} className="hover:bg-[#F7F8F5]/40 transition-colors align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#1A2E05]">{inq.name}</div>
                        {inq.cafe_name ? (
                          <span className="inline-block mt-0.5 text-[10px] font-semibold text-[#3F6212] bg-[#ECFCCB] px-2 py-0.5 rounded-full">
                            {inq.cafe_name}
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <a
                          href={isEmail ? `mailto:${inq.contact}` : `tel:${inq.contact.replace(/\s+/g, '')}`}
                          className="font-mono text-xs font-semibold text-[#3F6212] hover:underline"
                        >
                          {inq.contact}
                        </a>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-700 max-w-md break-words">
                        {inq.message}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap text-[#656D5E]">
                        <div>
                          {dt.toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono">
                          {dt.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </div>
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
