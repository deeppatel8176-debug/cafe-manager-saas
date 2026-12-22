'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Award,
  ShoppingBag,
  TrendingUp,
  MessageCircle,
  Edit2,
  Trash2,
  Clock,
  Receipt,
  X,
  Check,
  ChevronRight,
  Filter,
  ArrowUpDown,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { Customer, Order } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function CustomersPage() {
  const { customers, orders, settings, upsertCustomer, deleteCustomer } = useCafeStore();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'vip' | 'repeat' | 'loyalty'>('all');
  const [sortBy, setSortBy] = useState<'spent' | 'orders' | 'points' | 'recent' | 'name'>('spent');

  // Modal State
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewHistoryCustomer, setViewHistoryCustomer] = useState<Customer | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formDob, setFormDob] = useState('');
  const [formPoints, setFormPoints] = useState('0');
  const [formError, setFormError] = useState('');

  // Map orders to customers to ensure real-time calculated metrics
  const customerStatsMap = useMemo(() => {
    const map = new Map<string, { totalSpent: number; totalOrders: number; lastOrderAt?: string; orders: Order[] }>();

    orders.forEach((ord) => {
      if (ord.order_status === 'cancelled') return;

      const custKey = ord.customer_id || (ord.customer?.phone ? ord.customer.phone.replace(/\D/g, '') : null);
      if (!custKey) return;

      const current = map.get(custKey) || {
        totalSpent: 0,
        totalOrders: 0,
        lastOrderAt: undefined,
        orders: [],
      };

      current.totalSpent += ord.total_amount;
      current.totalOrders += 1;
      current.orders.push(ord);

      if (!current.lastOrderAt || new Date(ord.created_at) > new Date(current.lastOrderAt)) {
        current.lastOrderAt = ord.created_at;
      }

      map.set(custKey, current);
    });

    return map;
  }, [orders]);

  // Aggregate stats across all customers
  const overallStats = useMemo(() => {
    const totalCustomers = customers.length;
    let repeatCount = 0;
    let totalLifetimeRevenue = 0;
    let totalLoyaltyPoints = 0;

    customers.forEach((c) => {
      const cleanPhone = c.phone.replace(/\D/g, '');
      const live = customerStatsMap.get(c.id) || customerStatsMap.get(cleanPhone);
      const ordersCount = live?.totalOrders ?? c.total_orders;
      const spent = live?.totalSpent ?? c.total_spent;

      if (ordersCount > 1) repeatCount += 1;
      totalLifetimeRevenue += spent;
      totalLoyaltyPoints += c.loyalty_points || 0;
    });

    const repeatRate = totalCustomers > 0 ? Math.round((repeatCount / totalCustomers) * 100) : 0;
    const avgSpend = totalCustomers > 0 ? Math.round(totalLifetimeRevenue / totalCustomers) : 0;

    return {
      totalCustomers,
      repeatCount,
      repeatRate,
      totalLifetimeRevenue,
      totalLoyaltyPoints,
      avgSpend,
    };
  }, [customers, customerStatsMap]);

  // Filtered & Sorted Customers
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return customers
      .filter((c) => {
        // Search text matching
        const cleanPhone = c.phone.replace(/\D/g, '');
        const matchSearch =
          !q ||
          c.name.toLowerCase().includes(q) ||
          cleanPhone.includes(q) ||
          c.phone.includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.address && c.address.toLowerCase().includes(q));

        if (!matchSearch) return false;

        // Tab filters
        const live = customerStatsMap.get(c.id) || customerStatsMap.get(cleanPhone);
        const ordersCount = live?.totalOrders ?? c.total_orders;
        const spent = live?.totalSpent ?? c.total_spent;

        if (filterTab === 'vip') return spent >= 1000;
        if (filterTab === 'repeat') return ordersCount >= 2;
        if (filterTab === 'loyalty') return (c.loyalty_points || 0) > 0;

        return true;
      })
      .sort((a, b) => {
        const cleanA = a.phone.replace(/\D/g, '');
        const cleanB = b.phone.replace(/\D/g, '');
        const liveA = customerStatsMap.get(a.id) || customerStatsMap.get(cleanA);
        const liveB = customerStatsMap.get(b.id) || customerStatsMap.get(cleanB);

        const spentA = liveA?.totalSpent ?? a.total_spent;
        const spentB = liveB?.totalSpent ?? b.total_spent;
        const ordersA = liveA?.totalOrders ?? a.total_orders;
        const ordersB = liveB?.totalOrders ?? b.total_orders;

        if (sortBy === 'spent') return spentB - spentA;
        if (sortBy === 'orders') return ordersB - ordersA;
        if (sortBy === 'points') return (b.loyalty_points || 0) - (a.loyalty_points || 0);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'recent') {
          const dateA = liveA?.lastOrderAt || a.last_order_at || '';
          const dateB = liveB?.lastOrderAt || b.last_order_at || '';
          return dateB.localeCompare(dateA);
        }
        return 0;
      });
  }, [customers, searchQuery, filterTab, sortBy, customerStatsMap]);

  // Open Add modal
  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormDob('');
    setFormPoints('0');
    setFormError('');
    setIsAddEditOpen(true);
  };

  // Open Edit modal
  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormName(customer.name);
    setFormPhone(customer.phone);
    setFormEmail(customer.email || '');
    setFormAddress(customer.address || '');
    setFormDob(customer.dob || '');
    setFormPoints(String(customer.loyalty_points || 0));
    setFormError('');
    setIsAddEditOpen(true);
  };

  // Submit Add / Edit
  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Customer full name is required');
      return;
    }
    const cleanPhone = formPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number');
      return;
    }

    upsertCustomer({
      ...(editingCustomer ? { id: editingCustomer.id } : {}),
      name: formName.trim(),
      phone: cleanPhone,
      email: formEmail.trim() || undefined,
      address: formAddress.trim() || undefined,
      dob: formDob || undefined,
      loyalty_points: parseInt(formPoints, 10) || 0,
      total_spent: editingCustomer ? editingCustomer.total_spent : 0,
      total_orders: editingCustomer ? editingCustomer.total_orders : 0,
      last_order_at: editingCustomer?.last_order_at,
    });

    setIsAddEditOpen(false);
  };

  // Delete handler
  const handleDeleteCustomer = async (customer: Customer) => {
    if (window.confirm(`Are you sure you want to delete customer "${customer.name}" (${customer.phone})?`)) {
      await deleteCustomer(customer.id);
    }
  };

  // Customer order history list
  const activeCustomerOrders = useMemo(() => {
    if (!viewHistoryCustomer) return [];
    const cleanPhone = viewHistoryCustomer.phone.replace(/\D/g, '');
    return orders.filter(
      (o) =>
        o.customer_id === viewHistoryCustomer.id ||
        (o.customer?.phone && o.customer.phone.replace(/\D/g, '') === cleanPhone)
    );
  }, [viewHistoryCustomer, orders]);

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-5 select-none">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#E3E7DF]/70">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#FFF8EC]0 text-white flex items-center justify-center shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A2E05]">
                  Customers & Loyalty CRM
                </h1>
                <Badge variant="outline" className="bg-[#FFF8EC] border-[#D9F99D] text-[#3F6212] font-bold px-2 py-0.5">
                  {overallStats.totalCustomers} Customers
                </Badge>
              </div>
              <p className="text-xs text-[#656D5E] mt-0.5">
                Manage guest profiles, loyalty cashback points, repeat visit rates, and lifetime orders
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAdd}
            className="bg-[#3F6212] hover:bg-[#365314] text-white font-medium shadow-xs"
          >
            <UserPlus className="w-4 h-4 mr-1.5" />
            Add New Customer
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Customers */}
        <Card className="border-[#E3E7DF] bg-linear-to-br from-white to-amber-50/40 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <CardTitle className="text-[11px] font-semibold text-[#656D5E] uppercase tracking-wider">
              Total Registered Guests
            </CardTitle>
            <div className="w-7 h-7 rounded-lg bg-[#ECFCCB] text-[#3F6212] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-black text-[#1A2E05]">{overallStats.totalCustomers}</div>
            <p className="text-[11px] text-[#3F6212] font-medium mt-0.5">Active Guest Directory</p>
          </CardContent>
        </Card>

        {/* Repeat Customer Rate */}
        <Card className="border-[#E3E7DF] bg-linear-to-br from-white to-emerald-50/40 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <CardTitle className="text-[11px] font-semibold text-[#656D5E] uppercase tracking-wider">
              Repeat Customers
            </CardTitle>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-black text-emerald-700">
              {overallStats.repeatCount}{' '}
              <span className="text-xs font-semibold text-emerald-600">({overallStats.repeatRate}%)</span>
            </div>
            <p className="text-[11px] text-[#656D5E] mt-0.5">Visited cafe &gt; 1 time</p>
          </CardContent>
        </Card>

        {/* Total Customer Revenue */}
        <Card className="border-[#E3E7DF] bg-linear-to-br from-white to-blue-50/40 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <CardTitle className="text-[11px] font-semibold text-[#656D5E] uppercase tracking-wider">
              Lifetime Spend (LTV)
            </CardTitle>
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-black text-blue-900">
              {formatCurrency(overallStats.totalLifetimeRevenue)}
            </div>
            <p className="text-[11px] text-[#656D5E] mt-0.5">
              Avg {formatCurrency(overallStats.avgSpend)} / guest
            </p>
          </CardContent>
        </Card>

        {/* Loyalty Points */}
        <Card className="border-[#E3E7DF] bg-linear-to-br from-white to-orange-50/40 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <CardTitle className="text-[11px] font-semibold text-[#656D5E] uppercase tracking-wider">
              Loyalty Points Pool
            </CardTitle>
            <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#3F6212] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-black text-[#3F6212]">
              {overallStats.totalLoyaltyPoints.toLocaleString()} <span className="text-xs font-semibold text-[#656D5E]">Pts</span>
            </div>
            <p className="text-[11px] text-[#656D5E] mt-0.5">5% cashback rewards pool</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-[#E3E7DF]/70 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, 10-digit mobile, email, address..."
            className="pl-9 pr-8 text-xs h-9 bg-[#FFF8EC]/80 border-[#E3E7DF] focus:bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#656D5E]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            variant={filterTab === 'all' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilterTab('all')}
            className={filterTab === 'all' ? 'shrink-0 whitespace-nowrap bg-[#3F6212] text-white text-xs h-8' : 'shrink-0 whitespace-nowrap text-xs h-8 text-[#656D5E]'}
          >
            All ({customers.length})
          </Button>
          <Button
            variant={filterTab === 'repeat' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilterTab('repeat')}
            className={filterTab === 'repeat' ? 'shrink-0 whitespace-nowrap bg-[#3F6212] text-white text-xs h-8' : 'shrink-0 whitespace-nowrap text-xs h-8 text-[#656D5E]'}
          >
            Repeat ({overallStats.repeatCount})
          </Button>
          <Button
            variant={filterTab === 'vip' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilterTab('vip')}
            className={filterTab === 'vip' ? 'shrink-0 whitespace-nowrap bg-[#3F6212] text-white text-xs h-8' : 'shrink-0 whitespace-nowrap text-xs h-8 text-[#656D5E]'}
          >
            VIP Spenders (&gt;₹1K)
          </Button>
          <Button
            variant={filterTab === 'loyalty' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilterTab('loyalty')}
            className={filterTab === 'loyalty' ? 'shrink-0 whitespace-nowrap bg-[#3F6212] text-white text-xs h-8' : 'shrink-0 whitespace-nowrap text-xs h-8 text-[#656D5E]'}
          >
            With Points
          </Button>

          {/* Sort selection */}
          <div className="flex items-center gap-1 pl-2 border-l border-[#E3E7DF] ml-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs bg-[#FFF8EC] border border-zinc-300 rounded-md py-1 px-1.5 text-zinc-700 outline-none"
            >
              <option value="spent">Top Spend (₹)</option>
              <option value="orders">Most Orders</option>
              <option value="points">Loyalty Points</option>
              <option value="recent">Recent Visit</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customer Directory Table & Cards */}
      <Card className="border-[#E3E7DF] shadow-xs overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-14 h-14 rounded-full bg-[#ECFCCB] text-[#3F6212] flex items-center justify-center mx-auto mb-3">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-zinc-800">
              {searchQuery ? 'No customers matching your search' : 'No customers registered yet'}
            </h3>
            <p className="text-xs text-[#656D5E] max-w-md mx-auto mt-1">
              {searchQuery
                ? `We couldn't find any customer matching "${searchQuery}". Try searching another name or phone number.`
                : 'Customer profiles will automatically be saved during billing, or you can register them manually now.'}
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleOpenAdd} className="bg-[#3F6212] hover:bg-[#365314]">
                <UserPlus className="w-4 h-4 mr-1.5" />
                Add First Customer
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-[#FFF8EC] border-b border-[#E3E7DF] text-[11px] font-bold text-zinc-700 uppercase tracking-wider whitespace-nowrap">
                  <th className="py-3 px-4">Customer Details</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3 text-center">Orders</th>
                  <th className="py-3 px-3 text-right">Lifetime Spend</th>
                  <th className="py-3 px-3 text-center">Loyalty Points</th>
                  <th className="py-3 px-3">Last Visit</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {filteredCustomers.map((cust) => {
                  const cleanPhone = cust.phone.replace(/\D/g, '');
                  const live = customerStatsMap.get(cust.id) || customerStatsMap.get(cleanPhone);
                  const totalSpent = live?.totalSpent ?? cust.total_spent;
                  const totalOrders = live?.totalOrders ?? cust.total_orders;
                  const lastOrder = live?.lastOrderAt || cust.last_order_at;
                  const isVip = totalSpent >= 1000 || totalOrders >= 3;

                  // Initials
                  const initials = cust.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                  const whatsappMessage = encodeURIComponent(
                    `Hello ${cust.name}! Greetings from ${settings.cafe_name || 'CafeSync'} ☕\nThank you for choosing us. Your loyalty points balance is: ${cust.loyalty_points || 0} pts.\nWe look forward to serving you again soon!`
                  );

                  return (
                    <tr
                      key={cust.id}
                      className="hover:bg-[#FFF8EC]/30 transition-colors group"
                    >
                      {/* Name & Badge */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-linear-to-br from-amber-400 to-amber-600 text-white font-bold flex items-center justify-center text-xs shadow-xs shrink-0">
                            {initials || 'C'}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#1A2E05] group-hover:text-[#3F6212] transition-colors">
                                {cust.name}
                              </span>
                              {isVip && (
                                <Badge className="bg-[#ECFCCB] text-[#3F6212] border-[#D9F99D] text-[10px] py-0 px-1.5 font-bold">
                                  VIP
                                </Badge>
                              )}
                            </div>
                            {cust.address && (
                              <p className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5 truncate max-w-[200px]">
                                <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                                {cust.address}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Phone & Contact */}
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          <a
                            href={`tel:${cleanPhone}`}
                            className="font-mono font-medium text-zinc-800 hover:text-[#3F6212] flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5 text-zinc-400" />
                            {cust.phone}
                          </a>
                          {cust.email && (
                            <div className="text-[11px] text-[#656D5E] flex items-center gap-1 truncate max-w-[180px]">
                              <Mail className="w-3 h-3 text-zinc-400 shrink-0" />
                              {cust.email}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Orders Count */}
                      <td className="py-3 px-3 text-center">
                        <Badge
                          variant="outline"
                          className={
                            totalOrders > 1
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold'
                              : 'bg-[#FFF8EC] text-[#656D5E] border-[#E3E7DF]'
                          }
                        >
                          {totalOrders} {totalOrders === 1 ? 'order' : 'orders'}
                        </Badge>
                      </td>

                      {/* Total Spent */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-bold text-[#1A2E05]">{formatCurrency(totalSpent)}</span>
                      </td>

                      {/* Loyalty Points */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFCCB]/70 border border-[#D9F99D] text-[#1A2E05] font-bold text-xs">
                          <Award className="w-3.5 h-3.5 text-[#3F6212]" />
                          {cust.loyalty_points || 0}
                        </span>
                      </td>

                      {/* Last Visit */}
                      <td className="py-3 px-3">
                        <div className="text-[11px] text-[#656D5E] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-400 shrink-0" />
                          {lastOrder ? formatDateTime(lastOrder) : 'No visit yet'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* WhatsApp Greeting / Balance */}
                          <a
                            href={`https://wa.me/91${cleanPhone}?text=${whatsappMessage}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                            title="Send WhatsApp Greeting & Loyalty Points"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>

                          {/* Order History */}
                          <button
                            onClick={() => setViewHistoryCustomer(cust)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            title="View Orders History"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEdit(cust)}
                            className="p-1.5 rounded-lg text-[#3F6212] hover:bg-[#FFF8EC] hover:text-[#3F6212] transition-colors"
                            title="Edit Details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteCustomer(cust)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="Delete Customer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Customer Modal */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-[#E3E7DF] overflow-hidden">
            <div className="flex items-center justify-between p-4 bg-[#FFF8EC] border-b border-[#E3E7DF]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#3F6212] text-white flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1A2E05]">
                    {editingCustomer ? 'Edit Customer Profile' : 'Register New Customer'}
                  </h3>
                  <p className="text-[11px] text-[#656D5E]">
                    {editingCustomer ? 'Update guest contact & loyalty points' : 'Add guest to cafe CRM database'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddEditOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#ECFCCB] flex items-center justify-center text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-4 space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Customer Full Name <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  10-Digit Mobile Phone <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  type="tel"
                  maxLength={10}
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 9824908176"
                  className="text-xs h-9 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="guest@gmail.com"
                    className="text-xs h-9"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Loyalty Points
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={formPoints}
                    onChange={(e) => setFormPoints(e.target.value)}
                    className="text-xs h-9 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Delivery Address / Landmark
                </label>
                <Input
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="e.g. Flat 402, Royal Residency, Gaurav Path"
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Birthday (DOB for offers)
                </label>
                <Input
                  type="date"
                  value={formDob}
                  onChange={(e) => setFormDob(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E3E7DF]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddEditOpen(false)}
                  className="text-xs h-8"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="bg-[#3F6212] hover:bg-[#365314] text-white text-xs h-8 font-medium"
                >
                  <Check className="w-3.5 h-3.5 mr-1" />
                  {editingCustomer ? 'Update Customer' : 'Save Customer'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Order History Modal */}
      {viewHistoryCustomer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-[#E3E7DF] max-h-[85vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-[#FFF8EC]/80 border-b border-[#E3E7DF] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#3F6212] text-white font-bold flex items-center justify-center text-sm shadow-xs">
                  {viewHistoryCustomer.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1A2E05]">{viewHistoryCustomer.name}</h3>
                  <div className="flex items-center gap-2 text-[11px] text-[#656D5E]">
                    <span className="font-mono">{viewHistoryCustomer.phone}</span>
                    <span>•</span>
                    <span className="text-[#3F6212] font-semibold">
                      {viewHistoryCustomer.loyalty_points || 0} Loyalty Pts
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setViewHistoryCustomer(null)}
                className="w-8 h-8 rounded-full hover:bg-[#ECFCCB] flex items-center justify-center text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Orders List */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <div className="flex items-center justify-between pb-1 border-b border-[#E3E7DF] text-xs font-semibold text-[#656D5E]">
                <span>Order History ({activeCustomerOrders.length} bills)</span>
                <span>
                  Total Spend:{' '}
                  <strong className="text-[#3F6212]">
                    {formatCurrency(
                      activeCustomerOrders.reduce((sum, o) => sum + (o.order_status !== 'cancelled' ? o.total_amount : 0), 0)
                    )}
                  </strong>
                </span>
              </div>

              {activeCustomerOrders.length === 0 ? (
                <div className="p-8 text-center text-zinc-400 text-xs">
                  No orders recorded for this customer yet.
                </div>
              ) : (
                activeCustomerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 rounded-xl border border-[#E3E7DF] hover:border-[#D9F99D] bg-[#FFF8EC]/50 hover:bg-[#FFF8EC]/20 transition-all text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#1A2E05]">{ord.order_number}</span>
                        <Badge
                          variant="outline"
                          className={
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-[#FFF8EC] text-[#3F6212] border-[#D9F99D]'
                          }
                        >
                          {ord.payment_status.toUpperCase()}
                        </Badge>
                        <Badge variant="outline" className="bg-zinc-100 text-[#656D5E] uppercase">
                          {ord.order_type}
                        </Badge>
                      </div>
                      <span className="font-black text-sm text-[#1A2E05]">
                        {formatCurrency(ord.total_amount)}
                      </span>
                    </div>

                    {/* Items */}
                    <div className="text-[11px] text-[#656D5E] space-y-0.5 border-t border-[#E3E7DF]/60 pt-1.5">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span>
                            {it.quantity}x {it.item_name}
                          </span>
                          <span className="font-mono text-[#656D5E]">{formatCurrency(it.subtotal)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[10px] text-zinc-400 border-t border-[#E3E7DF]/50">
                      <span>{formatDateTime(ord.created_at)}</span>
                      <span>Payment: {ord.payment_status.toUpperCase()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-[#FFF8EC] border-t border-[#E3E7DF] flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewHistoryCustomer(null)}
                className="text-xs h-8"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
