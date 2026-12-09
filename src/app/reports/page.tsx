'use client';

import React, { useState, useMemo } from 'react';
import {
  PieChart,
  Layers,
  TrendingUp,
  BarChart3,
  Activity,
  Users,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Printer,
  FileSpreadsheet,
  Search,
  IndianRupee,
  Receipt,
  Download,
  CheckCircle2,
  Clock,
  Utensils,
  Bike,
  Package,
  Coffee,
  Sparkles,
  UserCheck,
  Percent,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Order, OrderItem } from '@/types';

type ReportType =
  | 'hub'
  | 'category_summary'
  | 'item_summary'
  | 'sales_summary'
  | 'order_report'
  | 'executive_sales'
  | 'employee_summary';

type DateFilter = 'all' | 'today' | 'yesterday' | 'this_week' | 'this_month';

export default function ReportsPage() {
  const { orders, categories, menuItems, expenses, settings } = useCafeStore();
  const { allStaff } = useAuthStore();

  const [activeReport, setActiveReport] = useState<ReportType>('hub');
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Filter Orders by selected Date Range
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
    const startOfWeek = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return orders.filter((o) => {
      const t = new Date(o.created_at).getTime();
      if (dateFilter === 'today') return t >= startOfToday;
      if (dateFilter === 'yesterday') return t >= startOfYesterday && t < startOfToday;
      if (dateFilter === 'this_week') return t >= startOfWeek;
      if (dateFilter === 'this_month') return t >= startOfMonth;
      return true; // 'all'
    });
  }, [orders, dateFilter]);

  // Paid orders in date range
  const paidOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.payment_status === 'paid');
  }, [filteredOrders]);

  // Overall Financial Stats
  const stats = useMemo(() => {
    const grossSales = paidOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0);
    const totalDiscounts = paidOrders.reduce((sum, o) => sum + (o.discount_amount || 0), 0);
    const totalCGST = paidOrders.reduce((sum, o) => sum + (o.cgst_amount || 0), 0);
    const totalSGST = paidOrders.reduce((sum, o) => sum + (o.sgst_amount || 0), 0);
    const totalTax = totalCGST + totalSGST;
    const netRevenue = paidOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
    const totalOrdersCount = filteredOrders.length;
    const avgOrderValue = totalOrdersCount > 0 ? netRevenue / (paidOrders.length || 1) : 0;

    return {
      grossSales,
      totalDiscounts,
      totalCGST,
      totalSGST,
      totalTax,
      netRevenue,
      totalOrdersCount,
      paidOrdersCount: paidOrders.length,
      avgOrderValue,
    };
  }, [filteredOrders, paidOrders]);

  // Helper map from menuItemId -> Category
  const categoryByItemMap = useMemo(() => {
    const map = new Map<string, { catId: string; catName: string }>();
    menuItems.forEach((m) => {
      const cat = categories.find((c) => c.id === m.category_id);
      map.set(m.id, {
        catId: m.category_id,
        catName: cat?.name || 'General Menu',
      });
      // Also map by name lowercase
      map.set(m.name.toLowerCase(), {
        catId: m.category_id,
        catName: cat?.name || 'General Menu',
      });
    });
    return map;
  }, [menuItems, categories]);

  // ---------------------------------------------------------------------------
  // REPORT 1: CATEGORY SUMMARY DATA
  // ---------------------------------------------------------------------------
  const categorySummaryData = useMemo(() => {
    const map: Record<
      string,
      {
        categoryId: string;
        categoryName: string;
        itemsSold: number;
        grossSales: number;
        discount: number;
        tax: number;
        netRevenue: number;
      }
    > = {};

    paidOrders.forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const catInfo =
          categoryByItemMap.get(item.menu_item_id) ||
          categoryByItemMap.get(item.item_name.toLowerCase()) || {
            catId: 'cat-general',
            catName: 'General Cafe',
          };

        if (!map[catInfo.catName]) {
          map[catInfo.catName] = {
            categoryId: catInfo.catId,
            categoryName: catInfo.catName,
            itemsSold: 0,
            grossSales: 0,
            discount: 0,
            tax: 0,
            netRevenue: 0,
          };
        }

        const itemSubtotal = item.subtotal || item.unit_price * item.quantity;
        map[catInfo.catName].itemsSold += item.quantity;
        map[catInfo.catName].grossSales += itemSubtotal;
        map[catInfo.catName].netRevenue += itemSubtotal;
      });
    });

    const totalNet = Object.values(map).reduce((s, c) => s + c.netRevenue, 0) || 1;

    return Object.values(map)
      .map((cat) => ({
        ...cat,
        sharePct: Math.round((cat.netRevenue / totalNet) * 100),
      }))
      .sort((a, b) => b.netRevenue - a.netRevenue);
  }, [paidOrders, categoryByItemMap]);

  // ---------------------------------------------------------------------------
  // REPORT 2: ITEM SUMMARY DATA
  // ---------------------------------------------------------------------------
  const itemSummaryData = useMemo(() => {
    const map: Record<
      string,
      {
        itemId: string;
        itemName: string;
        categoryName: string;
        quantitySold: number;
        unitPrice: number;
        grossAmount: number;
      }
    > = {};

    paidOrders.forEach((ord) => {
      (ord.items || []).forEach((item) => {
        const key = item.item_name;
        const catInfo =
          categoryByItemMap.get(item.menu_item_id) ||
          categoryByItemMap.get(item.item_name.toLowerCase()) || {
            catId: 'cat-general',
            catName: 'General',
          };

        if (!map[key]) {
          map[key] = {
            itemId: item.menu_item_id,
            itemName: item.item_name,
            categoryName: catInfo.catName,
            quantitySold: 0,
            unitPrice: item.unit_price,
            grossAmount: 0,
          };
        }

        map[key].quantitySold += item.quantity;
        map[key].grossAmount += item.subtotal || item.unit_price * item.quantity;
      });
    });

    let list = Object.values(map).sort((a, b) => b.grossAmount - a.grossAmount);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) => i.itemName.toLowerCase().includes(q) || i.categoryName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [paidOrders, categoryByItemMap, searchQuery]);

  // ---------------------------------------------------------------------------
  // REPORT 3: SALES SUMMARY DATA (Order / Invoice Wise)
  // ---------------------------------------------------------------------------
  const salesSummaryData = useMemo(() => {
    let list = [...paidOrders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.customer?.name?.toLowerCase().includes(q) ||
          o.table?.table_number?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [paidOrders, searchQuery]);

  // ---------------------------------------------------------------------------
  // REPORT 4: ORDER REPORT DATA (Order-wise Status & Collections)
  // ---------------------------------------------------------------------------
  const orderReportData = useMemo(() => {
    let list = [...filteredOrders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.kot_number?.toLowerCase().includes(q) ||
          o.order_status.toLowerCase().includes(q) ||
          o.payment_status.toLowerCase().includes(q)
      );
    }
    return list;
  }, [filteredOrders, searchQuery]);

  // ---------------------------------------------------------------------------
  // REPORT 5: EXECUTIVE SALES REPORT DATA
  // ---------------------------------------------------------------------------
  const executiveSalesData = useMemo(() => {
    // Breakdown by order type
    let dineInSales = 0;
    let dineInOrders = 0;
    let takeawaySales = 0;
    let takeawayOrders = 0;
    let deliverySales = 0;
    let deliveryOrders = 0;

    paidOrders.forEach((o) => {
      if (o.order_type === 'dine_in') {
        dineInSales += o.total_amount;
        dineInOrders += 1;
      } else if (o.order_type === 'takeaway') {
        takeawaySales += o.total_amount;
        takeawayOrders += 1;
      } else if (o.order_type === 'delivery') {
        deliverySales += o.total_amount;
        deliveryOrders += 1;
      }
    });

    // Top 5 Star Items
    const topItems = [...itemSummaryData].slice(0, 5);

    return {
      dineInSales,
      dineInOrders,
      takeawaySales,
      takeawayOrders,
      deliverySales,
      deliveryOrders,
      topItems,
    };
  }, [paidOrders, itemSummaryData]);

  // ---------------------------------------------------------------------------
  // REPORT 6: EMPLOYEE SUMMARY DATA
  // ---------------------------------------------------------------------------
  const employeeSummaryData = useMemo(() => {
    const staffMap: Record<
      string,
      {
        staffId: string;
        staffName: string;
        role: string;
        ordersHandled: number;
        totalCollected: number;
      }
    > = {};

    allStaff.forEach((s) => {
      staffMap[s.id] = {
        staffId: s.id,
        staffName: s.full_name,
        role: s.role.replace('_', ' ').toUpperCase(),
        ordersHandled: 0,
        totalCollected: 0,
      };
    });

    paidOrders.forEach((o) => {
      const staffKey = o.staff_id || allStaff[0]?.id || 'unknown';
      if (!staffMap[staffKey]) {
        staffMap[staffKey] = {
          staffId: staffKey,
          staffName: o.staff?.full_name || 'Counter Staff',
          role: 'CASHIER',
          ordersHandled: 0,
          totalCollected: 0,
        };
      }
      staffMap[staffKey].ordersHandled += 1;
      staffMap[staffKey].totalCollected += o.total_amount;
    });

    return Object.values(staffMap).sort((a, b) => b.totalCollected - a.totalCollected);
  }, [allStaff, paidOrders]);

  // CSV Export Handler
  const handleExportCSV = (filename: string, header: string, rows: string[]) => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += header + '\n';
    rows.forEach((r) => {
      csvContent += r + '\n';
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export by current active report
  const exportCurrentReport = () => {
    if (activeReport === 'category_summary') {
      const rows = categorySummaryData.map(
        (c) => `"${c.categoryName}",${c.itemsSold},${c.grossSales},${c.netRevenue},${c.sharePct}%`
      );
      handleExportCSV('category_summary_report', 'Category Name,Items Sold,Gross Sales,Net Revenue,Share %', rows);
    } else if (activeReport === 'item_summary') {
      const rows = itemSummaryData.map(
        (i) => `"${i.itemName}","${i.categoryName}",${i.quantitySold},${i.unitPrice},${i.grossAmount}`
      );
      handleExportCSV('item_summary_report', 'Item Name,Category,Quantity Sold,Unit Price,Gross Amount', rows);
    } else if (activeReport === 'sales_summary') {
      const rows = salesSummaryData.map(
        (s) =>
          `"${s.order_number}","${s.created_at}","${s.order_type}","${s.table?.table_number || 'N/A'}",${s.subtotal},${s.discount_amount},${s.tax_amount},${s.total_amount}`
      );
      handleExportCSV('sales_summary_report', 'Order Number,Date,Type,Table,Subtotal,Discount,Tax,Total Amount', rows);
    } else if (activeReport === 'order_report') {
      const rows = orderReportData.map(
        (o) =>
          `"${o.order_number}","${o.kot_number || ''}","${o.created_at}","${o.order_type}","${o.order_status}","${o.payment_status}",${o.total_amount}`
      );
      handleExportCSV('order_status_report', 'Order Number,KOT Number,Date,Type,Status,Payment Status,Total', rows);
    } else if (activeReport === 'employee_summary') {
      const rows = employeeSummaryData.map((e) => `"${e.staffName}","${e.role}",${e.ordersHandled},${e.totalCollected}`);
      handleExportCSV('employee_summary_report', 'Employee Name,Role,Orders Handled,Total Collection', rows);
    } else {
      // General sales export
      const rows = orders.map(
        (o) =>
          `"${o.order_number}","${o.created_at}","${o.order_type}","${o.payment_status}",${o.subtotal},${o.tax_amount},${o.total_amount}`
      );
      handleExportCSV('all_sales_report', 'Order Number,Date,Type,Payment Status,Subtotal,Tax,Total', rows);
    }
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* =========================================================================
          TOP BANNER & DATE FILTER CONTROLS
      ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-3 border-b border-[#E3E7DF]">
        <div>
          <div className="flex items-center gap-2">
            {activeReport !== 'hub' && (
              <button
                onClick={() => {
                  setActiveReport('hub');
                  setSearchQuery('');
                }}
                className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors shadow-2xs mr-1"
                title="Back to Reports Hub"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A2E05]">
              {activeReport === 'hub' ? 'Reports Screen' : getReportTitle(activeReport)}
            </h1>
          </div>
          <p className="text-xs text-[#656D5E] mt-0.5">
            {activeReport === 'hub'
              ? 'Petpooja analytics hub: Category, Item velocity, Order ledger, Sales & Employee reports'
              : getReportSubtitle(activeReport)}
          </p>
        </div>

        {/* Action Controls: Date Range, Print, Export */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Selector Pills */}
          <div className="bg-zinc-100 p-1 rounded-xl flex items-center gap-1 border border-[#E3E7DF] text-xs w-full sm:w-auto overflow-x-auto">
            <Calendar className="w-3.5 h-3.5 text-[#656D5E] ml-1.5 mr-0.5 shrink-0" />
            {(
              [
                { key: 'today', label: 'Today' },
                { key: 'yesterday', label: 'Yesterday' },
                { key: 'this_week', label: 'Last 7 Days' },
                { key: 'this_month', label: 'This Month' },
                { key: 'all', label: 'All Time' },
              ] as const
            ).map((df) => (
              <button
                key={df.key}
                onClick={() => setDateFilter(df.key)}
                className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-lg font-bold transition-all ${
                  dateFilter === df.key
                    ? 'bg-[#3F6212] text-white shadow-2xs'
                    : 'text-[#656D5E] hover:text-[#1A2E05] hover:bg-white/60'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="border-zinc-300 text-xs font-bold gap-1.5 bg-white shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5 text-[#656D5E]" />
            <span className="hidden sm:inline">Print</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={exportCurrentReport}
            className="text-xs font-bold gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* =========================================================================
          VIEW 1: REPORTS SCREEN HUB (Petpooja Card Grid)
      ========================================================================= */}
      {activeReport === 'hub' ? (
        <div className="space-y-6">
          {/* Quick Metrics Header Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-white border border-[#E3E7DF] shadow-2xs">
              <span className="text-[11px] font-bold text-[#656D5E] uppercase tracking-wider block">Net Revenue</span>
              <span className="text-xl font-black text-[#1A2E05] font-mono mt-0.5 block">
                {formatCurrency(stats.netRevenue)}
              </span>
              <span className="text-[10px] text-emerald-600 font-bold">{stats.paidOrdersCount} Paid Invoices</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E3E7DF] shadow-2xs">
              <span className="text-[11px] font-bold text-[#656D5E] uppercase tracking-wider block">Total GST</span>
              <span className="text-xl font-black text-blue-900 font-mono mt-0.5 block">
                {formatCurrency(stats.totalTax)}
              </span>
              <span className="text-[10px] text-[#656D5E]">CGST + SGST (5%)</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E3E7DF] shadow-2xs">
              <span className="text-[11px] font-bold text-[#656D5E] uppercase tracking-wider block">Average Bill (AOV)</span>
              <span className="text-xl font-black text-[#1A2E05] font-mono mt-0.5 block">
                {formatCurrency(stats.avgOrderValue)}
              </span>
              <span className="text-[10px] text-[#656D5E]">Per Table / Order</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E3E7DF] shadow-2xs">
              <span className="text-[11px] font-bold text-[#656D5E] uppercase tracking-wider block">Orders Processed</span>
              <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
                {stats.totalOrdersCount}
              </span>
              <span className="text-[10px] text-[#656D5E]">{dateFilter.replace('_', ' ').toUpperCase()}</span>
            </div>
          </div>

          {/* THE EXACT 6 REPORT CARDS FROM PETPOOJA */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 1. Category Summary */}
            <ReportHubCard
              icon={<PieChart className="w-5 h-5 text-zinc-700" />}
              title="Category Summary"
              description="Categories sold for the date and time selected."
              badgeText={`${categorySummaryData.length} Categories`}
              onClick={() => setActiveReport('category_summary')}
            />

            {/* 2. Item Summary */}
            <ReportHubCard
              icon={<Layers className="w-5 h-5 text-zinc-700" />}
              title="Item Summary"
              description="Items of the categories sold for the date and time selected."
              badgeText={`${itemSummaryData.length} Menu Items`}
              onClick={() => setActiveReport('item_summary')}
            />

            {/* 3. Sales Summary */}
            <ReportHubCard
              icon={<TrendingUp className="w-5 h-5 text-zinc-700" />}
              title="Sales Summary"
              description="Order/Invoice-wise sales report including the tips collected for the invoice."
              badgeText={formatCurrency(stats.netRevenue)}
              onClick={() => setActiveReport('sales_summary')}
            />

            {/* 4. Order Report */}
            <ReportHubCard
              icon={<BarChart3 className="w-5 h-5 text-zinc-700" />}
              title="Order Report"
              description="Order-wise status as well as collection report."
              badgeText={`${filteredOrders.length} Orders`}
              onClick={() => setActiveReport('order_report')}
            />

            {/* 5. Executive Sales Report */}
            <ReportHubCard
              icon={<Activity className="w-5 h-5 text-zinc-700" />}
              title="Executive Sales Report"
              description="A short breakdown of all your sales and bookings."
              badgeText="AOV & Channels"
              onClick={() => setActiveReport('executive_sales')}
            />

            {/* 6. Employee Summary */}
            <ReportHubCard
              icon={<Users className="w-5 h-5 text-zinc-700" />}
              title="Employee Summary"
              description="Employee-wise collection as well as a summary report along with waiter/delivery report."
              badgeText={`${allStaff.length} Staff Members`}
              onClick={() => setActiveReport('employee_summary')}
            />
          </div>

          {/* Top Selling Items & Categories Visual Highlights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            {/* Top Categories Progress Breakdown */}
            <Card className="border-[#E3E7DF] bg-white shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-[#3F6212]" />
                    Top Revenue Categories
                  </span>
                  <button
                    onClick={() => setActiveReport('category_summary')}
                    className="text-xs text-[#3F6212] hover:underline font-bold"
                  >
                    View All →
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {categorySummaryData.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">No category sales recorded in this period</p>
                ) : (
                  categorySummaryData.slice(0, 5).map((cat, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-[#1A2E05]">{cat.categoryName}</span>
                        <span className="font-mono font-bold text-[#1A2E05]">
                          {formatCurrency(cat.netRevenue)}{' '}
                          <span className="text-zinc-400 font-normal">({cat.sharePct}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-amber-700 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(5, cat.sharePct))}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Top Star Items */}
            <Card className="border-[#E3E7DF] bg-white shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#3F6212]" />
                    Best Selling Items
                  </span>
                  <button
                    onClick={() => setActiveReport('item_summary')}
                    className="text-xs text-[#3F6212] hover:underline font-bold"
                  >
                    View All →
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {itemSummaryData.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">No item sales recorded in this period</p>
                ) : (
                  itemSummaryData.slice(0, 5).map((it, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF]/80 flex items-center justify-between text-xs hover:border-[#D9F99D] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-[#ECFCCB] text-[#1A2E05] font-bold flex items-center justify-center text-[11px]">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-[#1A2E05]">{it.itemName}</p>
                          <span className="text-[10px] text-[#656D5E]">{it.categoryName}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-black text-[#1A2E05]">{formatCurrency(it.grossAmount)}</p>
                        <span className="text-[10px] text-[#656D5E]">{it.quantitySold} units sold</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* =========================================================================
            DETAILED REPORTS VIEWS
        ========================================================================= */
        <div className="space-y-4">
          {/* Back & Search Strip */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-[#E3E7DF] shadow-2xs">
            <button
              onClick={() => setActiveReport('hub')}
              className="text-xs font-bold text-[#1A2E05] hover:underline flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#3F6212]" />
              <span>Back to Reports Screen</span>
            </button>

            {/* Quick Filter Switcher between reports */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-xs">
              {(
                [
                  { key: 'category_summary', label: 'Categories' },
                  { key: 'item_summary', label: 'Items' },
                  { key: 'sales_summary', label: 'Sales' },
                  { key: 'order_report', label: 'Orders' },
                  { key: 'executive_sales', label: 'Executive' },
                  { key: 'employee_summary', label: 'Employees' },
                ] as const
              ).map((rep) => (
                <button
                  key={rep.key}
                  onClick={() => {
                    setActiveReport(rep.key);
                    setSearchQuery('');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    activeReport === rep.key
                      ? 'bg-[#ECFCCB] text-[#1A2E05] border border-[#D9F99D]'
                      : 'text-[#656D5E] hover:bg-zinc-100'
                  }`}
                >
                  {rep.label}
                </button>
              ))}
            </div>

            {/* Search Input for items / orders */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search report data..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F8F5] border border-[#E3E7DF] rounded-lg focus:bg-white focus:outline-none focus:border-[#3F6212]"
              />
            </div>
          </div>

          {/* 1. Category Summary Table View */}
          {activeReport === 'category_summary' && (
            <Card className="border-[#E3E7DF] bg-white shadow-2xs overflow-hidden">
              <CardHeader className="bg-[#F7F8F5] border-b border-[#E3E7DF] pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-[#3F6212]" />
                  Category Summary Report ({dateFilter.replace('_', ' ').toUpperCase()})
                </CardTitle>
                <CardDescription className="text-xs">
                  Item counts, gross sales, and proportional revenue share by category
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] font-bold text-[#656D5E] uppercase text-[11px]">
                        <th className="py-3 px-4">Category Name</th>
                        <th className="py-3 px-4 text-center">Items Sold (Qty)</th>
                        <th className="py-3 px-4 text-right">Gross Sales (₹)</th>
                        <th className="py-3 px-4 text-right">Net Revenue (₹)</th>
                        <th className="py-3 px-4 text-right">Revenue Share (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {categorySummaryData.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-zinc-400">
                            No category data found for the selected date range.
                          </td>
                        </tr>
                      ) : (
                        categorySummaryData.map((cat, idx) => (
                          <tr key={idx} className="hover:bg-[#F7F8F5]/40 transition-colors">
                            <td className="py-3 px-4 font-bold text-[#1A2E05]">{cat.categoryName}</td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-zinc-700">
                              {cat.itemsSold}
                            </td>
                            <td className="py-3 px-4 text-right font-mono">{formatCurrency(cat.grossSales)}</td>
                            <td className="py-3 px-4 text-right font-mono font-black text-[#1A2E05]">
                              {formatCurrency(cat.netRevenue)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="font-mono font-bold text-xs bg-[#ECFCCB] text-[#1A2E05] px-2 py-0.5 rounded border border-[#E3E7DF]">
                                {cat.sharePct}%
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 2. Item Summary Table View */}
          {activeReport === 'item_summary' && (
            <Card className="border-[#E3E7DF] bg-white shadow-2xs overflow-hidden">
              <CardHeader className="bg-[#F7F8F5] border-b border-[#E3E7DF] pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#3F6212]" />
                  Item Summary Report ({dateFilter.replace('_', ' ').toUpperCase()})
                </CardTitle>
                <CardDescription className="text-xs">
                  Item velocity, unit prices, and revenue breakdown per food & beverage item
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] font-bold text-[#656D5E] uppercase text-[11px]">
                        <th className="py-3 px-4">Item Name</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4 text-center">Quantity Sold</th>
                        <th className="py-3 px-4 text-right">Base Price (₹)</th>
                        <th className="py-3 px-4 text-right">Gross Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {itemSummaryData.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-zinc-400">
                            No menu items sold match the filter.
                          </td>
                        </tr>
                      ) : (
                        itemSummaryData.map((item, idx) => (
                          <tr key={idx} className="hover:bg-[#F7F8F5]/40 transition-colors">
                            <td className="py-3 px-4 font-bold text-[#1A2E05]">{item.itemName}</td>
                            <td className="py-3 px-4 text-[#656D5E]">
                              <span className="bg-zinc-100 px-2 py-0.5 rounded text-[11px] font-medium">
                                {item.categoryName}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-zinc-800">
                              {item.quantitySold} units
                            </td>
                            <td className="py-3 px-4 text-right font-mono">{formatCurrency(item.unitPrice)}</td>
                            <td className="py-3 px-4 text-right font-mono font-black text-[#1A2E05]">
                              {formatCurrency(item.grossAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 3. Sales Summary Table View (Invoice / Order-wise) */}
          {activeReport === 'sales_summary' && (
            <Card className="border-[#E3E7DF] bg-white shadow-2xs overflow-hidden">
              <CardHeader className="bg-[#F7F8F5] border-b border-[#E3E7DF] pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#3F6212]" />
                  Sales Summary Report ({dateFilter.replace('_', ' ').toUpperCase()})
                </CardTitle>
                <CardDescription className="text-xs">
                  Invoice-wise gross billing, discounts, GST, and net collections
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] font-bold text-[#656D5E] uppercase text-[11px]">
                        <th className="py-3 px-4">Invoice #</th>
                        <th className="py-3 px-4">Date & Time</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Table / Token</th>
                        <th className="py-3 px-4 text-right">Subtotal</th>
                        <th className="py-3 px-4 text-right">Discount</th>
                        <th className="py-3 px-4 text-right">GST Tax</th>
                        <th className="py-3 px-4 text-right">Net Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {salesSummaryData.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-zinc-400">
                            No paid sales found for this date selection.
                          </td>
                        </tr>
                      ) : (
                        salesSummaryData.map((ord) => (
                          <tr key={ord.id} className="hover:bg-[#F7F8F5]/40 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-[#1A2E05]">{ord.order_number}</td>
                            <td className="py-3 px-4 text-[#656D5E]">{new Date(ord.created_at).toLocaleString('en-IN')}</td>
                            <td className="py-3 px-4 capitalize font-semibold">
                              {ord.order_type === 'dine_in'
                                ? '🍽️ Dine In'
                                : ord.order_type === 'takeaway'
                                ? '🛍️ Takeaway'
                                : '🛵 Delivery'}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#1A2E05]">
                              {ord.table?.table_number ? `Table ${ord.table.table_number}` : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono">{formatCurrency(ord.subtotal)}</td>
                            <td className="py-3 px-4 text-right font-mono text-emerald-600 font-semibold">
                              {ord.discount_amount > 0 ? `-${formatCurrency(ord.discount_amount)}` : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[#656D5E]">
                              {formatCurrency(ord.tax_amount || 0)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-black text-[#1A2E05]">
                              {formatCurrency(ord.total_amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 4. Order Report Table View */}
          {activeReport === 'order_report' && (
            <Card className="border-[#E3E7DF] bg-white shadow-2xs overflow-hidden">
              <CardHeader className="bg-[#F7F8F5] border-b border-[#E3E7DF] pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#3F6212]" />
                  Order Report ({dateFilter.replace('_', ' ').toUpperCase()})
                </CardTitle>
                <CardDescription className="text-xs">
                  Full status audit (KOT, active, completed, cancelled) and payment status
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] font-bold text-[#656D5E] uppercase text-[11px]">
                        <th className="py-3 px-4">Order Ref</th>
                        <th className="py-3 px-4">KOT Ticket</th>
                        <th className="py-3 px-4">Channel</th>
                        <th className="py-3 px-4">Guest</th>
                        <th className="py-3 px-4">Order Status</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {orderReportData.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-zinc-400">
                            No orders found for this filter.
                          </td>
                        </tr>
                      ) : (
                        orderReportData.map((o) => (
                          <tr key={o.id} className="hover:bg-[#F7F8F5]/40 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-[#1A2E05]">{o.order_number}</td>
                            <td className="py-3 px-4 font-mono font-bold text-[#1A2E05]">
                              {o.kot_number || '-'}
                            </td>
                            <td className="py-3 px-4 capitalize font-medium">{o.order_type}</td>
                            <td className="py-3 px-4 text-zinc-700">
                              {o.customer?.name ? `${o.customer.name}` : 'Walk-in Guest'}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  o.order_status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : o.order_status === 'preparing'
                                    ? 'bg-[#ECFCCB] text-[#1A2E05]'
                                    : 'bg-zinc-100 text-zinc-700'
                                }`}
                              >
                                {o.order_status}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  o.payment_status === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {o.payment_status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[#1A2E05]">
                              {formatCurrency(o.total_amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 5. Executive Sales Report View */}
          {activeReport === 'executive_sales' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-[#E3E7DF] bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#656D5E] uppercase">🍽️ Dine-In Sales</span>
                    <Badge variant="outline" className="text-[10px] bg-[#F7F8F5] text-[#1A2E05] border-[#E3E7DF]">
                      {executiveSalesData.dineInOrders} Orders
                    </Badge>
                  </div>
                  <p className="text-2xl font-black font-mono text-[#1A2E05]">
                    {formatCurrency(executiveSalesData.dineInSales)}
                  </p>
                  <p className="text-[11px] text-[#656D5E]">In-cafe table service revenue</p>
                </Card>

                <Card className="border-[#E3E7DF] bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#656D5E] uppercase">🛍️ Takeaway Sales</span>
                    <Badge variant="outline" className="text-[10px] bg-[#F7F8F5] text-[#1A2E05] border-[#E3E7DF]">
                      {executiveSalesData.takeawayOrders} Orders
                    </Badge>
                  </div>
                  <p className="text-2xl font-black font-mono text-[#1A2E05]">
                    {formatCurrency(executiveSalesData.takeawaySales)}
                  </p>
                  <p className="text-[11px] text-[#656D5E]">Pick-up counter collection</p>
                </Card>

                <Card className="border-[#E3E7DF] bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#656D5E] uppercase">🛵 Delivery Sales</span>
                    <Badge variant="outline" className="text-[10px] bg-[#F7F8F5] text-[#1A2E05] border-[#E3E7DF]">
                      {executiveSalesData.deliveryOrders} Orders
                    </Badge>
                  </div>
                  <p className="text-2xl font-black font-mono text-[#1A2E05]">
                    {formatCurrency(executiveSalesData.deliverySales)}
                  </p>
                  <p className="text-[11px] text-[#656D5E]">Doorstep delivery channel</p>
                </Card>
              </div>

              {/* Channel Distribution Summary Card */}
              <Card className="border-[#E3E7DF] bg-white shadow-2xs">
                <CardHeader className="pb-3 border-b border-[#E3E7DF]">
                  <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#3F6212]" />
                    Executive Performance Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-2">
                      <span className="text-xs font-bold text-zinc-700">Average Order Value (AOV)</span>
                      <p className="text-2xl font-black font-mono text-[#1A2E05]">
                        {formatCurrency(stats.avgOrderValue)}
                      </p>
                      <p className="text-[11px] text-[#656D5E]">Calculated across all settled customer tickets</p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-2">
                      <span className="text-xs font-bold text-zinc-700">Total Tax Collected (GST 5%)</span>
                      <p className="text-2xl font-black font-mono text-blue-900">
                        {formatCurrency(stats.totalTax)}
                      </p>
                      <p className="text-[11px] text-[#656D5E]">
                        CGST: {formatCurrency(stats.totalCGST)} • SGST: {formatCurrency(stats.totalSGST)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 6. Employee Summary Table View */}
          {activeReport === 'employee_summary' && (
            <Card className="border-[#E3E7DF] bg-white shadow-2xs overflow-hidden">
              <CardHeader className="bg-[#F7F8F5] border-b border-[#E3E7DF] pb-3">
                <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#3F6212]" />
                  Employee & Staff Summary Report ({dateFilter.replace('_', ' ').toUpperCase()})
                </CardTitle>
                <CardDescription className="text-xs">
                  Cashier collections, orders billed, and employee audit ledger
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#F7F8F5]/80 border-b border-[#E3E7DF] font-bold text-[#656D5E] uppercase text-[11px]">
                        <th className="py-3 px-4">Staff Member</th>
                        <th className="py-3 px-4">System Role</th>
                        <th className="py-3 px-4 text-center">Orders Handled</th>
                        <th className="py-3 px-4 text-right">Total Collection (₹)</th>
                        <th className="py-3 px-4 text-right">Avg Collection / Order</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {employeeSummaryData.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-zinc-400">
                            No employee shift activity found in this period.
                          </td>
                        </tr>
                      ) : (
                        employeeSummaryData.map((emp, idx) => {
                          const avgPerOrder =
                            emp.ordersHandled > 0 ? emp.totalCollected / emp.ordersHandled : 0;
                          return (
                            <tr key={idx} className="hover:bg-[#F7F8F5]/40 transition-colors">
                              <td className="py-3 px-4">
                                <span className="font-bold text-[#1A2E05] flex items-center gap-2">
                                  <UserCheck className="w-3.5 h-3.5 text-[#3F6212]" />
                                  {emp.staffName}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="bg-zinc-100 px-2 py-0.5 rounded text-[11px] font-semibold text-zinc-700">
                                  {emp.role}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center font-mono font-bold text-zinc-800">
                                {emp.ordersHandled}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-black text-[#1A2E05]">
                                {formatCurrency(emp.totalCollected)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-zinc-700">
                                {formatCurrency(avgPerOrder)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// HELPER COMPONENT: REPORT HUB CARD (Matches exact Petpooja POS screen layout)
// -----------------------------------------------------------------------------
interface ReportHubCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  badgeText?: string;
  onClick: () => void;
}

function ReportHubCard({ icon, title, description, badgeText, onClick }: ReportHubCardProps) {
  return (
    <div
      onClick={onClick}
      className="group p-4 rounded-xl border border-[#E3E7DF]/90 bg-white hover:border-[#3F6212] hover:shadow-md cursor-pointer transition-all duration-150 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-3.5">
        {/* Circular Icon Container */}
        <div className="w-10 h-10 rounded-full bg-zinc-100 border border-[#E3E7DF] flex items-center justify-center shrink-0 group-hover:bg-[#ECFCCB] group-hover:border-[#D9F99D] transition-colors">
          {icon}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm text-[#1A2E05] group-hover:text-[#3F6212] transition-colors">
              {title}
            </h3>
            {badgeText && (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-zinc-100 text-[#656D5E] group-hover:bg-[#ECFCCB] group-hover:text-[#1A2E05] transition-colors">
                {badgeText}
              </span>
            )}
          </div>
          <p className="text-xs text-[#656D5E] mt-1 leading-relaxed max-w-xs">{description}</p>
        </div>
      </div>

      {/* Right Arrow */}
      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 group-hover:text-[#3F6212] group-hover:translate-x-1 transition-all">
        <ArrowRight className="w-4 h-4" />
      </div>
    </div>
  );
}

function getReportTitle(type: ReportType): string {
  switch (type) {
    case 'category_summary':
      return 'Category Summary Report';
    case 'item_summary':
      return 'Item Summary Report';
    case 'sales_summary':
      return 'Sales Summary (Invoice Wise)';
    case 'order_report':
      return 'Order Status & Collection Report';
    case 'executive_sales':
      return 'Executive Sales Report';
    case 'employee_summary':
      return 'Employee & Waiter Summary Report';
    default:
      return 'Reports';
  }
}

function getReportSubtitle(type: ReportType): string {
  switch (type) {
    case 'category_summary':
      return 'Categories sold for the date and time selected.';
    case 'item_summary':
      return 'Items of the categories sold for the date and time selected.';
    case 'sales_summary':
      return 'Order/Invoice-wise sales report including the tips collected for the invoice.';
    case 'order_report':
      return 'Order-wise status as well as collection report.';
    case 'executive_sales':
      return 'A short breakdown of all your sales and bookings.';
    case 'employee_summary':
      return 'Employee-wise collection as well as a summary report along with waiter/delivery report.';
    default:
      return '';
  }
}
