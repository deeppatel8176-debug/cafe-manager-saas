'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  Printer,
  XCircle,
  Eye,
  CheckCircle2,
  Calendar,
  X,
  FileText,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { Order, OrderStatus } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { ThermalInvoiceModal } from '@/components/billing/thermal-invoice-modal';

export default function OrdersPage() {
  const { orders, cancelOrder, updateOrderStatus, updatePaymentStatus } = useCafeStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<Order | null>(null);
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const filteredOrders = (orders || []).filter((o) => {
    if (!o) return false;
    const matchStatus = statusFilter === 'all' || o.order_status === statusFilter;
    const matchSearch =
      !searchQuery ||
      (o.order_number && o.order_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.kot_number && o.kot_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.customer?.name && o.customer.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.customer?.phone && o.customer.phone.includes(searchQuery));
    return matchStatus && matchSearch;
  });

  const handleConfirmCancel = () => {
    if (!cancelModalOrder || !cancelReason) return;
    cancelOrder(cancelModalOrder.id, cancelReason);
    setCancelModalOrder(null);
    setCancelReason('');
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-[#E3E7DF]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A2E05]">Order Management</h1>
          <p className="text-xs text-[#656D5E]">
            Track order lifecycle, cancel with audit reasons, and reprint GST invoices
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-[#E3E7DF] shadow-sm">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order #, KOT #, customer phone or name..."
            className="pl-9 h-10 text-xs rounded-lg"
          />
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 text-xs">
          {(
            [
              { key: 'all', label: 'All Orders' },
              { key: 'preparing', label: 'Preparing' },
              { key: 'ready', label: 'Ready' },
              { key: 'completed', label: 'Completed' },
              { key: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 font-bold rounded-lg transition-all ${
                statusFilter === tab.key
                  ? 'bg-[#3F6212] text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <Card className="border-[#E3E7DF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E7DF] bg-[#FFF8EC]/70 text-[#656D5E] font-semibold uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-4">Order / KOT #</th>
                <th className="py-3 px-4">Type & Table</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Line Items</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-zinc-400">
                    No orders match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FFF8EC]/70 transition-colors whitespace-nowrap">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-[#1A2E05] block">
                        {order.order_number}
                      </span>
                      <span className="text-[10px] text-[#656D5E] font-mono">
                        {order.kot_number || 'Direct Bill'}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant="outline" className="capitalize text-[10px] block w-fit mb-0.5">
                        {order.order_type.replace('_', ' ')}
                      </Badge>
                      <span className="text-[11px] text-[#656D5E]">
                        {order.table ? `Table ${order.table.table_number}` : 'No Table'}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-zinc-800 block">
                        {order.customer?.name || 'Walk-in Guest'}
                      </span>
                      {order.customer?.phone && (
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {order.customer.phone}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-xs truncate text-zinc-700">
                      {order.items && order.items.length > 0
                        ? order.items.map((i) => `${i.quantity}x ${i.item_name}`).join(', ')
                        : 'No items'}
                    </td>

                    <td className="py-3 px-4 font-bold text-[#1A2E05]">
                      {formatCurrency(order.total_amount)}
                    </td>

                    <td className="py-3 px-4">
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

                    <td className="py-3 px-4">
                      <Badge
                        variant={order.payment_status === 'paid' ? 'success' : 'warning'}
                        className="text-[10px] capitalize"
                      >
                        {order.payment_status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedOrderForInvoice(order)}
                          className="h-7 px-2 text-xs"
                          title="Print / View Invoice"
                        >
                          <Printer className="w-3.5 h-3.5 mr-1" />
                          Bill
                        </Button>

                        {order.order_status !== 'cancelled' && order.order_status !== 'completed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setCancelModalOrder(order)}
                            className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-50"
                            title="Cancel Order"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <h3 className="font-bold text-sm text-[#1A2E05]">
                Cancel Order {cancelModalOrder.order_number}
              </h3>
              <button
                onClick={() => setCancelModalOrder(null)}
                className="text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#656D5E]">
                Are you sure you want to cancel this order? This action will free up any assigned table and log an audit reason.
              </p>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Reason for Cancellation *
                </label>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Guest changed mind, item out of stock, payment declined"
                  className="w-full rounded-lg border border-[#E3E7DF] p-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
                  required
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCancelModalOrder(null)}>
                Dismiss
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleConfirmCancel}
                disabled={!cancelReason}
              >
                Confirm Cancellation
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {selectedOrderForInvoice && (
        <ThermalInvoiceModal
          order={selectedOrderForInvoice}
          isOpen={Boolean(selectedOrderForInvoice)}
          onClose={() => setSelectedOrderForInvoice(null)}
        />
      )}
    </div>
  );
}

