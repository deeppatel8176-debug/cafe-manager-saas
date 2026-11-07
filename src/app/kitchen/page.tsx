'use client';

import React, { useState } from 'react';
import {
  ChefHat,
  Clock,
  Printer,
  CheckCircle2,
  AlertCircle,
  Bell,
  Utensils,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { OrderStatus } from '@/types';

export default function KitchenPage() {
  const { orders, updateOrderStatus, settings } = useCafeStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'preparing' | 'ready'>('preparing');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Filter kitchen active orders
  const kitchenOrders = orders.filter((o) => {
    if (o.order_status === 'completed' || o.order_status === 'cancelled') return false;
    if (statusFilter === 'all') return true;
    return o.order_status === statusFilter;
  });

  const handleStatusAdvance = (orderId: string, currentStatus: OrderStatus) => {
    if (currentStatus === 'pending') {
      updateOrderStatus(orderId, 'preparing');
    } else if (currentStatus === 'preparing') {
      updateOrderStatus(orderId, 'ready');
    } else if (currentStatus === 'ready') {
      updateOrderStatus(orderId, 'served');
    }
  };

  const printKotTicket = (orderNumber: string, kotNumber?: string) => {
    window.print();
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-600/20 shrink-0">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
              Kitchen Display System (KDS)
            </h1>
            <p className="text-xs text-zinc-500">
              Incoming KOT tickets, preparation statuses, and line tickets
            </p>
          </div>
        </div>

        {/* Status Filters & Audio Chime Toggle */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              soundEnabled
                ? 'bg-orange-50 border-orange-200 text-orange-900'
                : 'bg-zinc-100 border-zinc-200 text-zinc-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-orange-600" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundEnabled ? 'Chime Active' : 'Muted'}</span>
          </button>

          <div className="flex items-center bg-white border border-zinc-200 p-1 rounded-xl shadow-sm text-xs overflow-x-auto">
            {(
              [
                { key: 'preparing', label: 'Preparing / In Progress' },
                { key: 'ready', label: 'Ready to Serve' },
                { key: 'all', label: 'All Active' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 font-bold rounded-lg transition-all ${
                  statusFilter === tab.key
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Kitchen Tickets */}
      {kitchenOrders.length === 0 ? (
        <div className="p-16 text-center border-2 border-dashed border-zinc-200 rounded-2xl bg-white space-y-3">
          <ChefHat className="w-12 h-12 text-zinc-300 mx-auto" />
          <h3 className="text-base font-bold text-zinc-800">Kitchen Queue is Clear!</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            All customer tickets have been prepared and served. New orders sent from the POS terminal will appear here instantly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {kitchenOrders.map((order) => {
            const isReady = order.order_status === 'ready';
            const isPreparing = order.order_status === 'preparing' || order.order_status === 'confirmed';

            return (
              <div
                key={order.id}
                className={`rounded-2xl border shadow-sm flex flex-col justify-between overflow-hidden bg-white transition-all ${
                  isReady
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-orange-200'
                }`}
              >
                {/* Ticket Header */}
                <div
                  className={`p-3.5 border-b flex items-center justify-between ${
                    isReady ? 'bg-emerald-50 border-emerald-200' : 'bg-orange-50/70 border-orange-200/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm text-zinc-900">
                        {order.kot_number || order.order_number}
                      </span>
                      <Badge variant="outline" className="text-[10px] uppercase font-bold">
                        {order.order_type.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                      <Clock className="w-3.5 h-3.5 text-orange-600" />
                      <span>
                        {new Date(order.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {order.table && (
                    <div className="text-right">
                      <span className="font-black text-sm text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-lg border border-amber-300">
                        {order.table.table_number}
                      </span>
                    </div>
                  )}
                </div>

                {/* Items List */}
                <div className="p-3.5 space-y-2.5 flex-1 divide-y divide-zinc-100">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="pt-2 first:pt-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-black text-sm text-zinc-900 leading-tight">
                            {item.quantity}x {item.item_name}
                          </p>
                          {item.variant_name && (
                            <span className="text-xs text-orange-800 font-semibold">
                              ({item.variant_name})
                            </span>
                          )}
                          {item.special_instructions && (
                            <p className="text-xs text-rose-700 font-bold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 mt-1">
                              * {item.special_instructions}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {order.notes && (
                    <div className="pt-2 text-xs text-amber-900 bg-amber-50/60 p-2 rounded-lg border border-amber-200">
                      <b>Order Note:</b> {order.notes}
                    </div>
                  )}
                </div>

                {/* Ticket Controls */}
                <div className="p-3 bg-zinc-50 border-t border-zinc-200 space-y-2">
                  {isPreparing && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStatusAdvance(order.id, 'preparing')}
                      className="w-full text-xs font-bold bg-orange-600 hover:bg-orange-700"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                      Mark Order Ready
                    </Button>
                  )}

                  {isReady && (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleStatusAdvance(order.id, 'ready')}
                      className="w-full text-xs font-bold"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                      Mark Served to Guest
                    </Button>
                  )}

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => printKotTicket(order.order_number, order.kot_number)}
                      className="flex-1 text-xs h-7"
                    >
                      <Printer className="w-3.5 h-3.5 mr-1" />
                      Print Ticket
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

