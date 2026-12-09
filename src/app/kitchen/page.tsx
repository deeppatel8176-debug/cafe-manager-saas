'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChefHat,
  Clock,
  Printer,
  CheckCircle2,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Crown,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { printCategoryWiseKot } from '@/lib/thermal-printer';
import { Order, OrderStatus } from '@/types';

// Play custom kitchen bell sound effect
let kitchenBellAudio: HTMLAudioElement | null = null;
function playKitchenChime() {
  if (typeof window === 'undefined') return;
  try {
    if (!kitchenBellAudio) {
      kitchenBellAudio = new Audio('/school-bell-ringing-sound-effect.mp3');
      kitchenBellAudio.volume = 0.85;
    }
    kitchenBellAudio.currentTime = 0;
    kitchenBellAudio.play().catch(() => {
      // Ignore audio autoplay block until user interacts
    });
  } catch {
    // Ignore audio errors
  }
}

export default function KitchenPage() {
  const { orders, settings, menuItems, categories, updateOrderStatus, syncWithSupabase } = useCafeStore();
  const { tenant } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'preparing' | 'ready'>('preparing');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showProPrompt, setShowProPrompt] = useState(false);
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());
  const [nowTime, setNowTime] = useState<string>('');

  const kdsRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<string> | null>(null);

  const isPro = tenant?.plan === 'pro' || tenant?.plan === 'enterprise';

  // Live clock for Full Screen KDS
  useEffect(() => {
    const updateClock = () => {
      setNowTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  // Poll Supabase every 5s so new POS & QR orders appear automatically
  useEffect(() => {
    const interval = setInterval(() => {
      syncWithSupabase();
    }, 5000);
    return () => clearInterval(interval);
  }, [syncWithSupabase]);

  // Detect newly arrived kitchen orders & ring chime
  useEffect(() => {
    const activeKitchenIds = orders
      .filter((o) => o.order_status === 'pending' || o.order_status === 'confirmed' || o.order_status === 'preparing')
      .map((o) => o.id);

    if (knownIdsRef.current === null) {
      knownIdsRef.current = new Set(activeKitchenIds);
      return;
    }

    const arrived: string[] = [];
    for (const id of activeKitchenIds) {
      if (!knownIdsRef.current.has(id)) {
        arrived.push(id);
        knownIdsRef.current.add(id);
      }
    }

    if (arrived.length > 0) {
      setNewOrderIds((prev) => {
        const next = new Set(prev);
        arrived.forEach((id) => next.add(id));
        return next;
      });
      if (soundEnabled && isPro) {
        playKitchenChime();
      }
      setTimeout(() => {
        setNewOrderIds((prev) => {
          const next = new Set(prev);
          arrived.forEach((id) => next.delete(id));
          return next;
        });
      }, 15000);
    }
  }, [orders, soundEnabled, isPro]);

  // Sync browser fullscreen state (e.g., when user presses Esc)
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!isPro) {
      setShowProPrompt(true);
      return;
    }
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        await (kdsRef.current || document.documentElement).requestFullscreen?.();
      } catch {
        // Fixed overlay still works even if native fullscreen is blocked
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        await document.exitFullscreen?.().catch(() => {});
      }
    }
  }, [isFullscreen, isPro]);

  const handleToggleSound = () => {
    if (!isPro) {
      setShowProPrompt(true);
      return;
    }
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      playKitchenChime();
    }
  };

  // Filter kitchen active orders
  const kitchenOrders = orders.filter((o) => {
    if (o.order_status === 'completed' || o.order_status === 'cancelled' || o.order_status === 'served') {
      return false;
    }
    if (statusFilter === 'all') return true;
    if (statusFilter === 'preparing') {
      return o.order_status === 'pending' || o.order_status === 'confirmed' || o.order_status === 'preparing';
    }
    return o.order_status === statusFilter;
  });

  const handleStatusAdvance = (orderId: string, currentStatus: OrderStatus) => {
    if (currentStatus === 'pending' || currentStatus === 'confirmed') {
      updateOrderStatus(orderId, 'preparing');
    } else if (currentStatus === 'preparing') {
      updateOrderStatus(orderId, 'ready');
    } else if (currentStatus === 'ready') {
      updateOrderStatus(orderId, 'served');
    }
  };

  const printKotTicket = (order: Order) => {
    printCategoryWiseKot({
      order,
      settings,
      menuItems,
      categories,
    });
  };

  return (
    <div
      ref={kdsRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F7F8F5] overflow-y-auto p-4 sm:p-6 space-y-5 select-none'
          : 'p-3 sm:p-6 pb-20 md:pb-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none'
      }
    >
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-3 border-b border-[#E3E7DF]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#3F6212] text-white flex items-center justify-center shadow-md shadow-orange-600/20 shrink-0">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className={`${isFullscreen ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} font-bold tracking-tight text-[#1A2E05]`}>
                Kitchen Display System (KDS)
              </h1>
              {isFullscreen && (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-mono text-xs">
                  LIVE • {nowTime}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[#656D5E]">
              Incoming KOT tickets, preparation statuses, and line tickets
            </p>
          </div>
        </div>

        {/* Controls: Full Screen (PRO), Chime Sound, Status Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            {/* Full Screen Button (Pro Feature) */}
            <button
              onClick={toggleFullscreen}
              className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              isFullscreen
                ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800'
                : isPro
                ? 'bg-[#F7F8F5] border-[#D9F99D] text-[#1A2E05] hover:bg-[#ECFCCB] shadow-2xs'
                : 'bg-zinc-100 border-[#E3E7DF] text-[#656D5E] hover:bg-zinc-200/70'
            }`}
            title={isPro ? 'Toggle Full Screen KDS View' : 'Full Screen KDS is a PRO feature'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 text-[#3F6212]" />
                <span>Full Screen</span>
                {!isPro && (
                  <span className="ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#D9F99D] text-[#1A2E05] text-[10px] font-black">
                    <Lock className="w-2.5 h-2.5" /> PRO
                  </span>
                )}
              </>
            )}
          </button>

          {/* Chime Toggle */}
          <button
            onClick={handleToggleSound}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              soundEnabled && isPro
                ? 'bg-[#F7F8F5] border-[#E3E7DF] text-[#1A2E05] hover:bg-orange-100'
                : 'bg-zinc-100 border-[#E3E7DF] text-[#656D5E]'
            }`}
            title={isPro ? 'Click to test/toggle kitchen chime bell' : 'Chime sound is a PRO feature'}
          >
            {soundEnabled && isPro ? (
              <Volume2 className="w-4 h-4 text-[#3F6212]" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{soundEnabled && isPro ? 'Chime Active' : 'Muted'}</span>
          </button>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 bg-white border border-[#E3E7DF] p-1 rounded-xl shadow-sm text-xs w-full sm:w-auto overflow-x-auto">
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
                className={`flex-1 sm:flex-initial shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all ${
                  statusFilter === tab.key
                    ? 'bg-[#3F6212] text-white shadow-sm'
                    : 'text-[#656D5E] hover:text-[#1A2E05]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pro Upgrade Banner Modal (for Starter plan) */}
      {showProPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs">
          <div className="bg-white rounded-3xl shadow-xl max-w-sm w-full p-6 text-center space-y-4 border border-[#E3E7DF]">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#ECFCCB] border border-[#D9F99D] flex items-center justify-center">
              <Crown className="w-7 h-7 text-[#3F6212]" />
            </div>
            <div className="space-y-1">
              <span className="inline-block bg-[#ECFCCB] text-[#1A2E05] text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                PRO Feature
              </span>
              <h3 className="text-lg font-bold text-[#1A2E05]">Full Screen KDS & Chime Alerts</h3>
              <p className="text-xs text-[#656D5E] leading-relaxed">
                Upgrade to the Pro Cafe plan to unlock Full Screen Kitchen Display Mode with large order cards and automatic chime bell alerts for new orders.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setShowProPrompt(false)} className="flex-1">
                Close
              </Button>
              <a
                href="/subscription"
                className="flex-1 inline-flex items-center justify-center bg-[#3F6212] hover:bg-[#631c22] text-white text-xs font-bold rounded-xl px-3 py-2"
              >
                Upgrade to Pro
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Grid of Kitchen Tickets */}
      {kitchenOrders.length === 0 ? (
        <div className="p-16 text-center border-2 border-dashed border-[#E3E7DF] rounded-2xl bg-white space-y-3">
          <ChefHat className="w-12 h-12 text-zinc-300 mx-auto" />
          <h3 className="text-base font-bold text-zinc-800">Kitchen Queue is Clear!</h3>
          <p className="text-xs text-[#656D5E] max-w-sm mx-auto">
            All customer tickets have been prepared and served. New orders sent from the POS terminal or Table QR will appear here instantly.
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-4 ${
            isFullscreen
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {kitchenOrders.map((order) => {
            const isReady = order.order_status === 'ready';
            const isPending = order.order_status === 'pending';
            const isPreparing =
              order.order_status === 'preparing' || order.order_status === 'confirmed' || isPending;
            const isNew = newOrderIds.has(order.id);
            const minsAgo = Math.max(
              0,
              Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000)
            );

            return (
              <div
                key={order.id}
                className={`rounded-2xl border shadow-sm flex flex-col justify-between overflow-hidden bg-white transition-all ${
                  isNew
                    ? 'border-2 border-orange-500 ring-4 ring-orange-400/25 shadow-lg'
                    : isReady
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-[#E3E7DF]'
                }`}
              >
                {/* Ticket Header */}
                <div
                  className={`p-3.5 border-b flex items-center justify-between ${
                    isReady
                      ? 'bg-emerald-50 border-emerald-200'
                      : isNew
                      ? 'bg-orange-100 border-[#D9F99D]'
                      : 'bg-[#F7F8F5]/70 border-[#E3E7DF]/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-mono font-black ${isFullscreen ? 'text-base' : 'text-sm'} text-[#1A2E05]`}>
                        {order.kot_number || order.order_number}
                      </span>
                      <Badge variant="outline" className="text-[10px] uppercase font-bold">
                        {order.order_type.replace('_', ' ')}
                      </Badge>
                      {isNew && (
                        <Badge className="bg-[#3F6212] text-white text-[10px] font-black animate-pulse">
                          <Sparkles className="w-2.5 h-2.5 mr-0.5" /> NEW
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-[#656D5E]">
                      <Clock className="w-3.5 h-3.5 text-[#3F6212]" />
                      <span>
                        {new Date(order.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="font-bold text-[#3F6212]">• {minsAgo}m ago</span>
                    </div>
                  </div>

                  {order.table && (
                    <div className="text-right">
                      <span className={`font-black ${isFullscreen ? 'text-base px-2.5 py-1' : 'text-sm px-2 py-0.5'} text-[#1A2E05] bg-[#D9F99D] rounded-lg border border-[#D9F99D]`}>
                        {order.table.table_number}
                      </span>
                    </div>
                  )}
                </div>

                {/* Items List */}
                <div className="p-4 space-y-2.5 flex-1 divide-y divide-zinc-100">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="pt-2 first:pt-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className={`font-black ${isFullscreen ? 'text-base' : 'text-sm'} text-[#1A2E05] leading-tight`}>
                            {item.quantity}x {item.item_name}
                          </p>
                          {item.variant_name && (
                            <span className="text-xs text-[#3F6212] font-semibold">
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
                    <div className="pt-2 text-xs text-[#1A2E05] bg-[#F7F8F5] p-2 rounded-lg border border-[#E3E7DF]">
                      <b>Order Note:</b> {order.notes}
                    </div>
                  )}
                </div>

                {/* Ticket Controls */}
                <div className="p-3 bg-[#F7F8F5] border-t border-[#E3E7DF] space-y-2">
                  {isPending && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStatusAdvance(order.id, 'pending')}
                      className="w-full text-xs font-bold bg-[#3F6212] hover:bg-[#365314]"
                    >
                      <Play className="w-3.5 h-3.5 mr-1.5" />
                      Accept & Start Preparing
                    </Button>
                  )}

                  {!isPending && isPreparing && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStatusAdvance(order.id, 'preparing')}
                      className="w-full text-xs font-bold bg-[#3F6212] hover:bg-[#365314]"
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
                      onClick={() => printKotTicket(order)}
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
