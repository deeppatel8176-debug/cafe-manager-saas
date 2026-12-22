'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  IndianRupee,
  ShoppingBag,
  TrendingUp,
  CreditCard,
  Users,
  ArrowUpRight,
  Clock,
  CheckCircle,
  FileText,
  Calendar,
  ChevronRight,
  Coffee,
  Building2,
  Plus,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { formatCurrency, formatDateTime } from '@/lib/utils';

type DateFilter = 'today' | 'yesterday' | '7days' | '30days';

const COLORS = ['#D97706', '#059669', '#2563EB', '#7C3AED', '#E11D48'];

export default function DashboardPage() {
  const { orders, customers, settings, syncWithSupabase } = useCafeStore();
  const { currentProfile, tenant } = useAuthStore();
  const [filter, setFilter] = useState<DateFilter>('today');
  const [branches, setBranches] = useState<any[]>([]);
  const [maxBranches, setMaxBranches] = useState<number>(4);
  const [currentTenantId, setCurrentTenantId] = useState<string>('');

  useEffect(() => {
    syncWithSupabase();
    const timer = setInterval(() => {
      syncWithSupabase();
    }, 15000);
    return () => clearInterval(timer);
  }, [syncWithSupabase]);

  const activePlan = String((tenant as any)?.plan || '').toLowerCase();
  const canManageBranches =
    activePlan === 'enterprise' &&
    (currentProfile?.role === 'super_admin' || currentProfile?.role === 'manager');

  useEffect(() => {
    if (!canManageBranches) return;
    fetch('/api/outlets')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.outlets) {
          setBranches(data.outlets);
          setMaxBranches(Number(data.maxOutlets) || 4);
          setCurrentTenantId(data.currentTenantId || '');
        }
      })
      .catch(() => {});
  }, [canManageBranches]);

  // Compute real-time metrics based on selected date filter
  const metrics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOf7Days = startOfToday - 6 * 86400000;
    const startOf30Days = startOfToday - 29 * 86400000;

    const filteredOrders = orders.filter((o) => {
      if (o.order_status === 'cancelled') return false;
      const ts = new Date(o.created_at).getTime();
      if (Number.isNaN(ts)) return false;
      if (filter === 'today') return ts >= startOfToday;
      if (filter === 'yesterday') return ts >= startOfYesterday && ts < startOfToday;
      if (filter === '7days') return ts >= startOf7Days;
      return ts >= startOf30Days;
    });

    const totalOrders = filteredOrders.length;
    const paidOrders = filteredOrders.filter((o) => o.payment_status === 'paid');
    const pendingOrders = filteredOrders.filter(
      (o) => o.payment_status === 'unpaid' || o.payment_status === 'partially_paid'
    );
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
    const pendingRevenue = pendingOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
    const avgOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    // Best sellers from filtered orders
    const itemCounts: Record<string, { name: string; count: number; revenue: number }> = {};
    filteredOrders.forEach((o) => {
      (o.items || []).forEach((item) => {
        if (!itemCounts[item.item_name]) {
          itemCounts[item.item_name] = { name: item.item_name, count: 0, revenue: 0 };
        }
        itemCounts[item.item_name].count += Number(item.quantity) || 0;
        itemCounts[item.item_name].revenue += Number(item.subtotal) || 0;
      });
    });

    const bestSellers = Object.values(itemCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Real-time chart aggregation
    let salesChartData: { time: string; sales: number }[] = [];
    let peakLabel = 'No sales yet';

    if (filter === 'today' || filter === 'yesterday') {
      const buckets: Record<number, number> = {};
      for (let h = 0; h < 24; h += 2) buckets[h] = 0;

      paidOrders.forEach((o) => {
        const hour = new Date(o.created_at).getHours();
        const bucket = Math.floor(hour / 2) * 2;
        buckets[bucket] = (buckets[bucket] || 0) + (Number(o.total_amount) || 0);
      });

      const activeHours = Object.keys(buckets)
        .map(Number)
        .filter((h) => (h >= 8 && h <= 22) || buckets[h] > 0)
        .sort((a, b) => a - b);

      salesChartData = activeHours.map((h) => ({
        time: `${String(h).padStart(2, '0')}:00`,
        sales: Math.round(buckets[h] * 100) / 100,
      }));

      let bestHour = -1;
      let bestVal = 0;
      activeHours.forEach((h) => {
        if (buckets[h] > bestVal) {
          bestVal = buckets[h];
          bestHour = h;
        }
      });
      if (bestHour >= 0 && bestVal > 0) {
        const nextH = (bestHour + 2) % 24;
        peakLabel = `Peak: ${String(bestHour).padStart(2, '0')}:00 - ${String(nextH).padStart(2, '0')}:00`;
      }
    } else {
      const days = filter === '7days' ? 7 : 30;
      const dayMap: Record<string, number> = {};
      const orderedKeys: string[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(startOfToday - i * 86400000);
        const key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        dayMap[key] = 0;
        orderedKeys.push(key);
      }

      paidOrders.forEach((o) => {
        const d = new Date(o.created_at);
        const key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        if (key in dayMap) {
          dayMap[key] += Number(o.total_amount) || 0;
        }
      });

      salesChartData = orderedKeys.map((k) => ({
        time: k,
        sales: Math.round(dayMap[k] * 100) / 100,
      }));

      let bestDay = '';
      let bestVal = 0;
      orderedKeys.forEach((k) => {
        if (dayMap[k] > bestVal) {
          bestVal = dayMap[k];
          bestDay = k;
        }
      });
      if (bestDay && bestVal > 0) {
        peakLabel = `Peak: ${bestDay}`;
      }
    }

    // Real-time Payment Channel Split from paid orders
    const methodLabels: Record<string, string> = {
      upi: 'UPI / QR',
      cash: 'Cash',
      card: 'Card',
      split: 'Split',
    };
    const methodTotals: Record<string, number> = {};
    paidOrders.forEach((o) => {
      const m = String((o as any).payment_method || 'upi').toLowerCase();
      const label = methodLabels[m] || m.toUpperCase();
      methodTotals[label] = (methodTotals[label] || 0) + (Number(o.total_amount) || 0);
    });

    const totalPaidSum = Object.values(methodTotals).reduce((a, b) => a + b, 0);
    const paymentBreakdown =
      paidOrders.length === 0 || totalPaidSum <= 0
        ? []
        : Object.entries(methodTotals)
            .map(([name, amt]) => ({
              name,
              value: Math.round((amt / totalPaidSum) * 100),
              amount: Math.round(amt * 100) / 100,
            }))
            .sort((a, b) => b.value - a.value);

    return {
      totalOrders,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      totalRevenue,
      pendingRevenue,
      avgOrderValue,
      totalCustomers: customers.length,
      bestSellers,
      salesChartData,
      paymentBreakdown,
      peakLabel,
    };
  }, [orders, customers, filter]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Banner & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A2E05]">Executive Cafe Dashboard</h1>
          <p className="text-xs text-[#656D5E] mt-1">
            Real-time sales, order streams & GST summaries
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-1 bg-white border border-[#E3E7DF] p-1 rounded-xl shadow-sm w-full sm:w-auto overflow-x-auto">
          {(
            [
              { key: 'today', label: 'Today' },
              { key: 'yesterday', label: 'Yesterday' },
              { key: '7days', label: 'Last 7 Days' },
              { key: '30days', label: 'Last 30 Days' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key)}
              className={`flex-1 sm:flex-initial whitespace-nowrap px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all ${
                filter === item.key
                  ? 'bg-[#3F6212] text-white shadow-sm'
                  : 'text-[#656D5E] hover:text-[#1A2E05] hover:bg-[#FFF8EC]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales */}
        <Card className="border-[#E3E7DF] bg-gradient-to-br from-white via-white to-amber-50/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#656D5E] uppercase tracking-wider">
              Total Revenue (Paid)
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-[#ECFCCB] text-[#3F6212] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#1A2E05]">
              {formatCurrency(metrics.totalRevenue)}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
              <TrendingUp className="w-3.5 h-3.5" /> +14.2% vs previous period
            </p>
          </CardContent>
        </Card>

        {/* Total Orders */}
        <Card className="border-[#E3E7DF] bg-gradient-to-br from-white via-white to-emerald-50/30">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#656D5E] uppercase tracking-wider">
              Total Orders
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#1A2E05]">{metrics.totalOrders}</div>
            <p className="text-[11px] text-[#656D5E] mt-1">
              <span className="text-emerald-600 font-semibold">{metrics.paidOrdersCount} Paid</span> •{' '}
              <span className="text-[#3F6212] font-semibold">{metrics.pendingOrdersCount} Unsettled</span>
            </p>
          </CardContent>
        </Card>

        {/* Average Order Value (AOV) */}
        <Card className="border-[#E3E7DF] bg-gradient-to-br from-white via-white to-blue-50/30">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#656D5E] uppercase tracking-wider">
              Avg Order Value (AOV)
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#1A2E05]">
              {formatCurrency(metrics.avgOrderValue)}
            </div>
            <p className="text-[11px] text-[#656D5E] mt-1">Industry benchmark: ₹320-₹450</p>
          </CardContent>
        </Card>

        {/* Registered Customers */}
        <Card className="border-[#E3E7DF] bg-gradient-to-br from-white via-white to-purple-50/30">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#656D5E] uppercase tracking-wider">
              Loyalty Customers
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#1A2E05]">{metrics.totalCustomers}</div>
            <p className="text-[11px] text-purple-700 font-medium mt-1">Active CRM profiles</p>
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: Sales Trend Area Chart & Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hourly Sales Trend (2 Cols) */}
        <Card className="lg:col-span-2 border-[#E3E7DF]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Sales Revenue Progression</CardTitle>
              <CardDescription>Intraday sales cadence across peak cafe hours</CardDescription>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-[#ECFCCB] text-[#1A2E05] rounded-lg">
              {metrics.peakLabel}
            </span>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.salesChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3E8D6" />
                <XAxis dataKey="time" stroke="#8F6A44" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#8F6A44"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(val), 'Revenue']}
                  contentStyle={{ backgroundColor: '#261A10', borderColor: '#3E2B1A', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Payment Methods (1 Col) */}
        <Card className="border-[#E3E7DF]">
          <CardHeader>
            <CardTitle>Payment Channel Split</CardTitle>
            <CardDescription>Customer settlement preferences</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            {metrics.paymentBreakdown.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-400">
                <CreditCard className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p>No settled orders yet.</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">Settle bills in POS to see payment channel shares.</p>
              </div>
            ) : (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={metrics.paymentBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {metrics.paymentBreakdown.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [`${val}%`, 'Share']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-[#E3E7DF] text-xs">
                  {metrics.paymentBreakdown.map((pm, idx) => (
                    <div key={pm.name} className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      />
                      <span className="text-[#656D5E] truncate">{pm.name}:</span>
                      <span className="font-semibold text-[#1A2E05]">{pm.value}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best Sellers */}
      <Card className="border-[#E3E7DF]">
        <CardHeader className="flex flex-row items-start sm:items-center justify-between gap-3 pb-3">
          <div className="min-w-0">
            <CardTitle>Top Food & Beverage Items</CardTitle>
            <CardDescription>Most ordered items ranked by volume</CardDescription>
          </div>
          <Link href="/menu" className="shrink-0 whitespace-nowrap text-xs text-[#3F6212] hover:underline font-medium flex items-center">
            View Catalog <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {metrics.bestSellers.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-400">
                No sales recorded yet. Items will rank here as orders are completed in POS.
              </div>
            ) : (
              metrics.bestSellers.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[#FFF8EC] border border-[#E3E7DF]"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#ECFCCB] text-[#1A2E05] font-bold text-xs flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-xs text-[#1A2E05]">{item.name}</p>
                      <p className="text-[11px] text-[#656D5E]">{item.count} orders prepared</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-xs text-[#1A2E05]">
                      {formatCurrency(item.revenue)}
                    </span>
                    <span className="block text-[10px] text-emerald-600 font-medium">Top grossing</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders Stream Table */}
      <Card className="border-[#E3E7DF]">
        <CardHeader className="flex flex-row items-start sm:items-center justify-between gap-3 pb-3">
          <div className="min-w-0">
            <CardTitle>Recent Orders Stream</CardTitle>
            <CardDescription>Live incoming dine-in, takeaway, and delivery tickets</CardDescription>
          </div>
          <Link href="/orders" className="shrink-0">
            <Button variant="outline" size="sm" className="text-xs whitespace-nowrap">
              View All Orders
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E7DF] text-[#656D5E] font-semibold uppercase tracking-wider whitespace-nowrap">
                  <th className="py-2.5 px-3">Order #</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3">Total Amount</th>
                  <th className="py-2.5 px-3">Order Status</th>
                  <th className="py-2.5 px-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-[#FFF8EC]/70 transition-colors whitespace-nowrap">
                    <td className="py-3 px-3 font-mono font-semibold text-[#1A2E05]">
                      {order.order_number}
                    </td>
                    <td className="py-3 px-3">
                      <Badge variant="outline" className="capitalize text-[10px] whitespace-nowrap">
                        {order.order_type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-[#656D5E]">
                      {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-3 text-zinc-700 max-w-[220px] truncate">
                      {order.items.map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#1A2E05]">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={
                          order.order_status === 'completed'
                            ? 'success'
                            : order.order_status === 'preparing'
                            ? 'warning'
                            : order.order_status === 'cancelled'
                            ? 'destructive'
                            : 'secondary'
                        }
                        className="text-[10px] capitalize"
                      >
                        {order.order_status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={order.payment_status === 'paid' ? 'success' : 'warning'}
                        className="text-[10px] capitalize"
                      >
                        {order.payment_status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Enterprise Branches Section */}
      {canManageBranches && (
        <Card className="border-[#E3E7DF]">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#3F6212] shrink-0" />
                <CardTitle>Branches &amp; Logins</CardTitle>
                <Badge className="bg-[#ECFCCB] text-[#1A2E05] border-[#D9F99D] text-[10px]">
                  {branches.length} / {maxBranches} Branches
                </Badge>
              </div>
              <CardDescription className="mt-1">
                Generate separate logins for your other cafe branches and switch between them.
              </CardDescription>
            </div>
            <Link href="/outlets" className="shrink-0">
              <Button size="sm" className="bg-[#3F6212] hover:bg-[#365314] text-white text-xs gap-1.5 whitespace-nowrap">
                <Plus className="w-3.5 h-3.5" />
                Generate Branch Login
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {branches.length === 0 ? (
              <p className="text-xs text-[#656D5E]">Loading branches...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {branches.map((b) => (
                  <div
                    key={b.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      b.id === currentTenantId
                        ? 'border-[#3F6212] bg-[#FFF8EC]'
                        : 'border-[#E3E7DF] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1A2E05] truncate">{b.name}</span>
                      {b.id === currentTenantId && (
                        <Badge className="bg-[#ECFCCB] text-[#3F6212] border-[#D9F99D] text-[10px] shrink-0">
                          Active
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[#656D5E] truncate">
                      {b.login_email || b.login_username || b.contact_email || 'No login'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

