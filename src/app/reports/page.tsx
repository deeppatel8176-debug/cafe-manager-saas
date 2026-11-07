'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  FileSpreadsheet,
  TrendingUp,
  IndianRupee,
  Receipt,
  Percent,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { formatCurrency } from '@/lib/utils';

export default function ReportsPage() {
  const { orders, expenses, settings } = useCafeStore();
  const [reportType, setReportType] = useState<'sales' | 'gst' | 'items' | 'pnl'>('sales');

  const reportStats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment_status === 'paid');
    const grossSales = paidOrders.reduce((sum, o) => sum + o.subtotal, 0);
    const totalDiscounts = paidOrders.reduce((sum, o) => sum + o.discount_amount, 0);
    const totalCGST = paidOrders.reduce((sum, o) => sum + o.cgst_amount, 0);
    const totalSGST = paidOrders.reduce((sum, o) => sum + o.sgst_amount, 0);
    const totalGST = totalCGST + totalSGST;
    const netRevenue = paidOrders.reduce((sum, o) => sum + o.total_amount, 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const estimatedProfit = netRevenue - totalGST - totalExpenses;

    // Item-wise sales
    const itemMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    paidOrders.forEach((o) => {
      o.items.forEach((item) => {
        if (!itemMap[item.item_name]) {
          itemMap[item.item_name] = { name: item.item_name, qty: 0, revenue: 0 };
        }
        itemMap[item.item_name].qty += item.quantity;
        itemMap[item.item_name].revenue += item.subtotal;
      });
    });

    return {
      orderCount: paidOrders.length,
      grossSales,
      totalDiscounts,
      totalCGST,
      totalSGST,
      totalGST,
      netRevenue,
      totalExpenses,
      estimatedProfit,
      itemWise: Object.values(itemMap).sort((a, b) => b.revenue - a.revenue),
    };
  }, [orders, expenses]);

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Order Number,Date,Type,Payment Status,Subtotal,Discount,CGST,SGST,Total\n';
    orders.forEach((o) => {
      csvContent += `${o.order_number},${o.created_at},${o.order_type},${o.payment_status},${o.subtotal},${o.discount_amount},${o.cgst_amount},${o.sgst_amount},${o.total_amount}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cafe_sales_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
            Financial & GST Analytics Reports
          </h1>
          <p className="text-xs text-zinc-500">
            GST compliance filings, item velocity, P&L estimations, and CSV export
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-1.5" />
            Print Report
          </Button>

          <Button variant="primary" size="sm" onClick={handleExportCSV}>
            <FileSpreadsheet className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2 overflow-x-auto">
        {[
          { key: 'sales', label: 'Revenue Overview' },
          { key: 'gst', label: 'GST Tax Compliance' },
          { key: 'items', label: 'Item-wise Product Sales' },
          { key: 'pnl', label: 'Estimated Profit & Loss' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setReportType(tab.key as any)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              reportType === tab.key
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-amber-200/60 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500 uppercase">Gross Sales</CardTitle>
            <IndianRupee className="w-4 h-4 text-amber-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-900">
              {formatCurrency(reportStats.grossSales)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">{reportStats.orderCount} paid orders</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/60 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500 uppercase">Total GST Collected</CardTitle>
            <Receipt className="w-4 h-4 text-blue-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">
              {formatCurrency(reportStats.totalGST)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              CGST: {formatCurrency(reportStats.totalCGST)} • SGST: {formatCurrency(reportStats.totalSGST)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/60 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500 uppercase">Operational Expenses</CardTitle>
            <TrendingUp className="w-4 h-4 text-rose-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-700">
              {formatCurrency(reportStats.totalExpenses)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">{expenses.length} recorded entries</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/60 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-zinc-500 uppercase">Estimated Net Margin</CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                reportStats.estimatedProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatCurrency(reportStats.estimatedProfit)}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">After GST & operational costs</p>
          </CardContent>
        </Card>
      </div>

      {/* Content depending on report tab */}
      {reportType === 'gst' && (
        <Card className="border-amber-200/60">
          <CardHeader>
            <CardTitle>GST Tax Summary for Monthly GSTR-3B / GSTR-1</CardTitle>
            <CardDescription>
              Filing parameters based on cafe GSTIN ({settings.gstin})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <span className="text-zinc-500 font-semibold uppercase">Central GST (CGST 2.5%)</span>
                <p className="text-xl font-bold text-zinc-900">{formatCurrency(reportStats.totalCGST)}</p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <span className="text-zinc-500 font-semibold uppercase">State GST (SGST 2.5%)</span>
                <p className="text-xl font-bold text-zinc-900">{formatCurrency(reportStats.totalSGST)}</p>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                <span className="text-amber-900 font-semibold uppercase">Total Tax Liability</span>
                <p className="text-xl font-black text-amber-950">{formatCurrency(reportStats.totalGST)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {reportType === 'items' && (
        <Card className="border-amber-200/60">
          <CardHeader>
            <CardTitle>Product & Beverage Sales Breakdown</CardTitle>
            <CardDescription>Units sold and gross revenue per menu item</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 font-semibold text-zinc-500 uppercase">
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Quantity Sold</th>
                    <th className="py-2.5 px-3">Gross Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {reportStats.itemWise.map((item) => (
                    <tr key={item.name} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-3 font-semibold text-zinc-900">{item.name}</td>
                      <td className="py-2.5 px-3">{item.qty} units</td>
                      <td className="py-2.5 px-3 font-bold text-zinc-900">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {reportType === 'sales' && (
        <Card className="border-amber-200/60">
          <CardHeader>
            <CardTitle>Detailed Sales Ledger</CardTitle>
            <CardDescription>Transaction-level billing registry</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 font-semibold text-zinc-500 uppercase">
                    <th className="py-2.5 px-3">Invoice #</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Subtotal</th>
                    <th className="py-2.5 px-3">Discount</th>
                    <th className="py-2.5 px-3">CGST</th>
                    <th className="py-2.5 px-3">SGST</th>
                    <th className="py-2.5 px-3">Net Total</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-zinc-900">{o.order_number}</td>
                      <td className="py-2.5 px-3 capitalize">{o.order_type}</td>
                      <td className="py-2.5 px-3">{formatCurrency(o.subtotal)}</td>
                      <td className="py-2.5 px-3 text-emerald-600 font-medium">
                        {o.discount_amount > 0 ? `-${formatCurrency(o.discount_amount)}` : '-'}
                      </td>
                      <td className="py-2.5 px-3">{formatCurrency(o.cgst_amount)}</td>
                      <td className="py-2.5 px-3">{formatCurrency(o.sgst_amount)}</td>
                      <td className="py-2.5 px-3 font-bold text-zinc-900">{formatCurrency(o.total_amount)}</td>
                      <td className="py-2.5 px-3">
                        <Badge
                          variant={o.payment_status === 'paid' ? 'success' : 'warning'}
                          className="text-[10px] capitalize"
                        >
                          {o.payment_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {reportType === 'pnl' && (
        <Card className="border-amber-200/60">
          <CardHeader>
            <CardTitle>Estimated Profit & Loss Summary</CardTitle>
            <CardDescription>Operating statement for the current period</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs max-w-lg">
            <div className="flex justify-between py-1.5 border-b border-zinc-100">
              <span className="text-zinc-600">Gross Sales Revenue:</span>
              <span className="font-mono font-bold">{formatCurrency(reportStats.grossSales)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-zinc-100 text-emerald-700">
              <span>Less: Customer Discounts Allowed:</span>
              <span className="font-mono font-bold">-{formatCurrency(reportStats.totalDiscounts)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-zinc-100 text-blue-700">
              <span>Less: GST Tax Liability (CGST + SGST):</span>
              <span className="font-mono font-bold">-{formatCurrency(reportStats.totalGST)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-zinc-100 text-rose-700">
              <span>Less: Operational & Petty Expenses:</span>
              <span className="font-mono font-bold">-{formatCurrency(reportStats.totalExpenses)}</span>
            </div>
            <div className="flex justify-between py-2 border-t-2 border-zinc-800 text-sm font-black">
              <span>Estimated Net Cafe Profit:</span>
              <span className="font-mono">{formatCurrency(reportStats.estimatedProfit)}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

