'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  IndianRupee,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  Download,
  CreditCard,
  Building2,
} from 'lucide-react';
import {
  getBillingAndRevenue,
  type PlanRevenueBreakdown,
  type SubscriptionPaymentRecord,
} from '../actions';

export default function AdminBillingPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalCollected: 0,
    thisMonthCollected: 0,
    mrr: 0,
    arr: 0,
    paidCount: 0,
    pendingCount: 0,
    failedCount: 0,
  });
  const [planBreakdown, setPlanBreakdown] = useState<PlanRevenueBreakdown[]>([]);
  const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'created' | 'failed'>('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getBillingAndRevenue();
      setSummary(data.summary);
      setPlanBreakdown(data.planBreakdown);
      setPayments(data.payments);
    } catch (err) {
      console.error('Failed to load billing data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.tenant_name.toLowerCase().includes(q) ||
        p.contact_email.toLowerCase().includes(q) ||
        p.plan_id.toLowerCase().includes(q) ||
        p.razorpay_order_id.toLowerCase().includes(q) ||
        (p.razorpay_payment_id || '').toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery, statusFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Cafe Name',
      'Email',
      'Plan',
      'Cycle',
      'Amount (INR)',
      'Status',
      'Razorpay Order ID',
      'Razorpay Payment ID',
    ];
    const rows = filteredPayments.map((p) => [
      new Date(p.paid_at || p.created_at).toISOString(),
      `"${p.tenant_name.replace(/"/g, '""')}"`,
      p.contact_email,
      p.plan_id,
      p.billing_cycle,
      String(p.amount),
      p.status,
      p.razorpay_order_id,
      p.razorpay_payment_id || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saas-billing-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">Billing &amp; Revenue</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">
            Track Razorpay subscription payments, MRR, ARR, and plan-wise revenue
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            disabled={filteredPayments.length === 0}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] disabled:opacity-50 text-zinc-800 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#3F6212]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#3F6212] hover:bg-[#631D23] text-white text-xs font-bold shadow-md shadow-black/5 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Total Collected</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-[#1A2E05]">
              ₹{summary.totalCollected.toLocaleString('en-IN')}
            </span>
            <p className="text-[11px] text-[#656D5E] mt-1">{summary.paidCount} successful payments</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">This Month</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFCCB] text-[#1A2E05] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-[#1A2E05]">
              ₹{summary.thisMonthCollected.toLocaleString('en-IN')}
            </span>
            <p className="text-[11px] text-[#656D5E] mt-1">Current calendar month</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Platform MRR</span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-[#1A2E05]">
              ₹{summary.mrr.toLocaleString('en-IN')}
            </span>
            <p className="text-[11px] text-[#656D5E] mt-1">
              ARR: ₹{summary.arr.toLocaleString('en-IN')}/yr
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Payment Health</span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-[#1A2E05] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-2xl font-black text-[#3F6212]">{summary.pendingCount}</span>
            <span className="text-xs text-[#656D5E] font-semibold">Pending</span>
            <span className="text-2xl font-black text-rose-600">{summary.failedCount}</span>
            <span className="text-xs text-[#656D5E] font-semibold">Failed</span>
          </div>
        </div>
      </div>

      {/* Plan-wise MRR Breakdown */}
      {planBreakdown.length > 0 && (
        <div className="rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-[#1A2E05] mb-4 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#3F6212]" />
            Active MRR Breakdown by Plan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {planBreakdown.map((item) => (
              <div
                key={item.planId}
                className="rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1A2E05]">
                    {item.planName}
                  </p>
                  <p className="text-[11px] text-[#656D5E] mt-0.5">
                    {item.activeCount} active cafes × ₹{item.monthlyPrice.toLocaleString('en-IN')}/mo
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-[#1A2E05]">
                    ₹{item.mrrContribution.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] font-semibold text-[#656D5E]">MRR</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transactions Table */}
      <div className="rounded-2xl border border-[#E3E7DF] bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E7DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cafe, email, plan, or Razorpay ID..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-xl">
            {(['all', 'paid', 'created', 'failed'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#1A2E05] shadow-2xs'
                    : 'text-[#656D5E] hover:text-[#1A2E05]'
                }`}
              >
                {status === 'created' ? 'Pending' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E3E7DF] bg-[#F7F8F5]/40 text-[11px] font-bold uppercase tracking-wider text-[#656D5E]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Cafe / Tenant</th>
                <th className="py-3 px-4">Plan &amp; Cycle</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Razorpay Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100/70 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#656D5E] font-medium">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#3F6212]" />
                    Loading billing transactions...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#656D5E]">
                    No subscription transactions found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F8F5]/30 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap text-[#656D5E]">
                      <div className="font-semibold text-[#1A2E05]">
                        {new Date(p.paid_at || p.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {new Date(p.paid_at || p.created_at).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#1A2E05]">{p.tenant_name}</div>
                      <div className="text-[11px] text-[#656D5E]">{p.contact_email || p.tenant_slug}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#ECFCCB] text-[#1A2E05] font-bold uppercase text-[10px]">
                        {p.plan_id}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#656D5E] capitalize">
                        ({p.billing_cycle})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-black text-[#1A2E05]">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      {p.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Paid
                        </span>
                      ) : p.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                          <XCircle className="w-3 h-3" /> Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F7F8F5] text-[#3F6212] border border-[#E3E7DF] text-[11px] font-bold">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#656D5E]">
                      <div>Order: {p.razorpay_order_id || '—'}</div>
                      {p.razorpay_payment_id && (
                        <div className="text-emerald-700">Pay: {p.razorpay_payment_id}</div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
