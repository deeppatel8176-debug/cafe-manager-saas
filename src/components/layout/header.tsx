'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Bell,
  Clock,
  Sparkles,
  ShoppingBag,
  Layers,
  CheckCircle2,
  AlertTriangle,
  X,
  Menu,
  Building2,
  ChevronDown,
  Megaphone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCafeStore } from '@/lib/store/cafe-store';
import { usePosCartStore } from '@/lib/store/pos-cart-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { useUiStore } from '@/lib/store/ui-store';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { notifications, markNotificationRead, clearNotifications, settings, syncWithSupabase } = useCafeStore();
  const { heldOrders, resumeHeldOrder } = usePosCartStore();
  const { currentProfile, tenant } = useAuthStore();
  const { toggleMobileSidebar } = useUiStore();

  const [time, setTime] = useState<string>('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHeldOrders, setShowHeldOrders] = useState(false);
  const [outlets, setOutlets] = useState<{ id: string; name: string; is_active: boolean }[]>([]);
  const [showOutletMenu, setShowOutletMenu] = useState(false);
  const [waiterCalls, setWaiterCalls] = useState<{ id: string; table_number: string; created_at: string }[]>([]);
  const [announcements, setAnnouncements] = useState<
    { id: string; title: string; message: string; type: string; created_at: string }[]
  >([]);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState<string[]>([]);
  const knownCallIdsRef = useRef<Set<string> | null>(null);
  const lastRtRingRef = useRef<number>(0);
  const bellAudioRef = useRef<HTMLAudioElement | null>(null);

  // Global F2 shortcut to jump directly to POS terminal from any page in the app
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        if (pathname !== '/pos') {
          router.push('/pos');
        } else {
          const searchInput = document.getElementById('pos-search-input');
          searchInput?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [router, pathname]);

  useEffect(() => {
    const isPublicOrAuthRoute =
      pathname === '/' ||
      pathname?.startsWith('/invoice') ||
      pathname?.startsWith('/t/') ||
      pathname === '/t' ||
      pathname?.startsWith('/m/') ||
      pathname?.startsWith('/admin') ||
      pathname?.startsWith('/auth/') ||
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/forgot-password' ||
      pathname === '/reset-password' ||
      pathname === '/privacy-policy' ||
      pathname === '/terms';

    if (!isPublicOrAuthRoute) {
      // Initial sync with real-time session and cloud database
      const initSession = async () => {
        await useAuthStore.getState().fetchCurrentSession();
        await syncWithSupabase();
      };
      initSession();

      try {
        const stored = JSON.parse(localStorage.getItem('dismissed_platform_announcements') || '[]');
        if (Array.isArray(stored)) setDismissedAnnouncementIds(stored);
      } catch {}

      fetch('/api/announcements')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (Array.isArray(data?.announcements)) {
            setAnnouncements(data.announcements);
          }
        })
        .catch(() => {});

      const checkActiveStatus = () => {
        useAuthStore.getState().fetchCurrentSession();
      };
      var statusPoll = setInterval(checkActiveStatus, 15000);
      window.addEventListener('focus', checkActiveStatus);
      var cleanupStatusPoll = () => {
        clearInterval(statusPoll);
        window.removeEventListener('focus', checkActiveStatus);
      };
    }

    const update = () => {
      setTime(
        new Intl.DateTimeFormat('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date())
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => {
      clearInterval(interval);
      if (cleanupStatusPoll) cleanupStatusPoll();
    };
  }, [syncWithSupabase, pathname]);

  // Redirect unsubscribed / paused accounts to /subscription before allowing Dashboard/POS access
  useEffect(() => {
    const subStatus = (tenant as any)?.subscription_status;
    const trialEnds = (tenant as any)?.trial_ends_at;
    const hasFutureTrial = Boolean(trialEnds && new Date(trialEnds).getTime() > Date.now());
    if (
      pathname &&
      pathname !== '/subscription' &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/t') &&
      !pathname.startsWith('/invoice') &&
      pathname !== '/' &&
      pathname !== '/login' &&
      pathname !== '/register' &&
      (subStatus === 'canceled' || (subStatus === 'paused' && !hasFutureTrial))
    ) {
      router.replace('/subscription?onboarding=1');
    }
  }, [tenant, pathname, router]);

  useEffect(() => {
    if (tenant?.plan === 'enterprise') {
      fetch('/api/outlets')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.outlets && Array.isArray(data.outlets)) {
            setOutlets(data.outlets);
          }
        })
        .catch(() => {});
    }
  }, [tenant?.plan, tenant?.id]);

  const handleQuickSwitchOutlet = async (outletId: string) => {
    if (outletId === tenant?.id) {
      setShowOutletMenu(false);
      return;
    }
    const res = await fetch('/api/outlets/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outletId }),
    });
    if (res.ok) {
      useCafeStore.getState().resetStore();
      try {
        localStorage.removeItem('saas-cafe-management-store-v2');
        localStorage.removeItem('petpooja-cart-store-v2');
      } catch {}
      window.location.reload();
    }
  };

  useEffect(() => {
    const isPro = tenant?.plan === 'pro' || tenant?.plan === 'enterprise';
    const isPublicOrAuthRoute =
      pathname === '/' ||
      pathname?.startsWith('/invoice') ||
      pathname?.startsWith('/t/') ||
      pathname === '/t' ||
      pathname?.startsWith('/m/') ||
      pathname?.startsWith('/admin') ||
      pathname?.startsWith('/auth/') ||
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/forgot-password' ||
      pathname === '/reset-password' ||
      pathname === '/privacy-policy' ||
      pathname === '/terms';

    if (!isPro || isPublicOrAuthRoute || !tenant?.id) return;

    // Preload boxing-bell.mp3 for 0ms audio playback latency
    if (typeof window !== 'undefined' && !bellAudioRef.current) {
      const a = new Audio('/boxing-bell.mp3');
      a.preload = 'auto';
      a.volume = 1.0;
      bellAudioRef.current = a;
    }

    const playBell = () => {
      try {
        const audio = bellAudioRef.current || new Audio('/boxing-bell.mp3');
        audio.currentTime = 0;
        audio.volume = 1.0;
        audio.play().catch(() => {});
      } catch {}
    };

    // 1. Instant Supabase Realtime Broadcast listener (<100ms)
    let rtChannel: ReturnType<typeof supabase.channel> | null = null;
    if (isSupabaseConfigured() && supabase) {
      rtChannel = supabase
        .channel(`waiter-bell-${tenant.id}`)
        .on('broadcast', { event: 'ring' }, ({ payload }) => {
          if (!payload) return;
          lastRtRingRef.current = Date.now();
          playBell();
          setWaiterCalls((prev) => {
            const exists = prev.some((c) => c.id === payload.id);
            if (exists) return prev;
            return [
              {
                id: payload.id || `rt-${Date.now()}`,
                table_number: payload.table_number || 'Dine-In',
                created_at: payload.created_at || new Date().toISOString(),
              },
              ...prev,
            ];
          });
        })
        .subscribe();
    }

    // 2. Backup DB poll for persistence & multi-tab acknowledgment sync
    const pollWaiterCalls = async () => {
      try {
        const res = await fetch('/api/waiter-call', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const calls: { id: string; table_number: string; created_at: string }[] = data.calls || [];
        setWaiterCalls(calls);

        if (knownCallIdsRef.current === null) {
          knownCallIdsRef.current = new Set(calls.map((c) => c.id));
          return;
        }

        let hasNew = false;
        for (const c of calls) {
          if (!knownCallIdsRef.current.has(c.id)) {
            knownCallIdsRef.current.add(c.id);
            hasNew = true;
          }
        }

        // Only ring from poll if Realtime didn't already ring within the last 8s
        if (hasNew && Date.now() - lastRtRingRef.current > 8000) {
          playBell();
        }
      } catch {}
    };

    pollWaiterCalls();
    const t = setInterval(pollWaiterCalls, 6000);
    return () => {
      clearInterval(t);
      if (rtChannel && supabase) {
        supabase.removeChannel(rtChannel);
      }
    };
  }, [tenant?.plan, tenant?.id, pathname]);

  const acknowledgeWaiterCall = async (callId: string) => {
    setWaiterCalls((prev) => prev.filter((c) => c.id !== callId));
    if (callId.startsWith('rt-')) {
      await fetch('/api/waiter-call', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acknowledgeAll: true }),
      }).catch(() => {});
      return;
    }
    await fetch('/api/waiter-call', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callId }),
    }).catch(() => {});
  };

  const dismissAnnouncement = (id: string) => {
    setDismissedAnnouncementIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      try {
        localStorage.setItem('dismissed_platform_announcements', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const unreadAnnouncements = announcements.filter((a) => !dismissedAnnouncementIds.includes(a.id));
  const unreadCount = notifications.filter((n) => !n.is_read).length + unreadAnnouncements.length;

  const hasFutureTrial = Boolean(
    (tenant as any)?.trial_ends_at && new Date((tenant as any).trial_ends_at).getTime() > Date.now()
  );
  const isOnboardingPaywall =
    pathname === '/subscription' &&
    ((tenant as any)?.subscription_status === 'canceled' ||
      ((tenant as any)?.subscription_status === 'paused' && !hasFutureTrial));

  // Hide staff header on customer-facing pages, landing page, unpaid onboarding and SaaS auth/admin pages
  if (
    isOnboardingPaywall ||
    pathname === '/' ||
    pathname?.startsWith('/invoice') ||
    pathname?.startsWith('/t/') ||
    pathname === '/t' ||
    pathname?.startsWith('/m/') ||
    pathname?.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/privacy-policy' ||
    pathname === '/terms'
  ) {
    return null;
  }

  return (
    <>
    {waiterCalls.length > 0 && (
      <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-xs w-full animate-in slide-in-from-bottom-4">
        {waiterCalls.map((call) => (
          <div
            key={call.id}
            className="bg-rose-600 text-white rounded-2xl p-3.5 shadow-2xl border-2 border-rose-300 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 animate-bounce">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs font-black tracking-wide uppercase">Waiter Needed!</p>
                <p className="text-sm font-bold">
                  Table {call.table_number} is calling
                </p>
              </div>
            </div>
            <button
              onClick={() => acknowledgeWaiterCall(call.id)}
              className="px-2.5 py-1.5 rounded-xl bg-white text-rose-700 font-black text-xs hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
            >
              Got It
            </button>
          </div>
        ))}
      </div>
    )}
    <header className="h-16 border-b border-[#E3E7DF] bg-white/90 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Mobile Menu Toggle & Quick Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={toggleMobileSidebar}
          className="md:hidden p-2 -ml-1 rounded-xl text-[#4D5547] hover:bg-[#FFF8EC] hover:text-[#1A2E05] transition-colors"
          title="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Cafe Logo & Brand in Header for Mobile */}
        <div className="md:hidden flex items-center gap-2 mr-1">
          <div className="h-8 w-8 rounded-full bg-[#FFF8EC] border border-[#E3E7DF] overflow-hidden shrink-0">
            <img src={settings.logo_url || '/logo.png'} alt={settings.cafe_name || 'Cafe Logo'} className="h-full w-full object-cover" />
          </div>
          <span className="font-semibold text-xs text-[#1A2E05] sm:hidden truncate max-w-[80px]">
            {settings.cafe_name || 'CafeSync Manager'}
          </span>
        </div>

        {currentProfile?.role !== 'waiter' && (
          <Link href="/pos">
            <Button variant="primary" size="sm" className="px-2.5 sm:px-3 text-xs">
              <ShoppingBag className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Quick POS (F2)</span>
              <span className="sm:hidden font-bold">POS</span>
            </Button>
          </Link>
        )}

        {/* Held Orders quick badge */}
        {heldOrders.length > 0 && (
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHeldOrders(!showHeldOrders)}
              className="border-[#E3E7DF] bg-[#FFF8EC] text-[#1A2E05] hover:bg-[#ECFCCB]/60 text-xs px-2 sm:px-3"
            >
              <Layers className="w-3.5 h-3.5 sm:mr-1 text-[#3F6212]" />
              <span className="hidden sm:inline">Held Orders</span>
              <span className="sm:ml-1.5 bg-[#3F6212] text-white font-bold px-1.5 py-0.2 text-[10px] rounded-full">
                {heldOrders.length}
              </span>
            </Button>

            {showHeldOrders && (
              <div className="absolute left-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-[#E3E7DF] p-3 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E3E7DF]">
                  <span className="font-semibold text-xs text-[#1A2E05]">Held Orders Queue</span>
                  <button onClick={() => setShowHeldOrders(false)} className="text-[#656D5E] hover:text-[#1A2E05]">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {heldOrders.map((ho) => (
                    <div
                      key={ho.id}
                      className="p-2 rounded-lg bg-[#FFF8EC] border border-[#E3E7DF] text-xs flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-zinc-800">
                          {ho.table ? `Table ${ho.table.table_number}` : ho.orderType.toUpperCase()}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {ho.items.length} items • Held at {ho.heldAt}
                        </p>
                      </div>
                      <Link href="/pos">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 text-xs px-2"
                          onClick={() => {
                            resumeHeldOrder(ho.id);
                            setShowHeldOrders(false);
                          }}
                        >
                          Resume
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Outlet Switcher, Live Clock & Notification Controls */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Multi-Outlet Switcher (Enterprise Plan) */}
        {tenant?.plan === 'enterprise' && outlets.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setShowOutletMenu(!showOutletMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFF8EC] border border-[#E3E7DF] hover:bg-[#ECFCCB]/60 text-[#1A2E05] text-xs font-semibold transition-colors"
              title="Switch Outlet"
            >
              <Building2 className="w-3.5 h-3.5 text-[#3F6212]" />
              <span className="max-w-[110px] truncate hidden sm:inline">
                {tenant.name || settings.cafe_name || 'Outlet'}
              </span>
              <ChevronDown className="w-3 h-3 text-[#656D5E]" />
            </button>

            {showOutletMenu && (
              <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-[#E3E7DF] p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#656D5E]">
                  Switch Outlet ({outlets.length})
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto mt-1">
                  {outlets.map((o) => {
                    const active = o.id === tenant.id;
                    return (
                      <button
                        key={o.id}
                        disabled={!o.is_active}
                        onClick={() => handleQuickSwitchOutlet(o.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-[#ECFCCB] text-[#3F6212] font-bold'
                            : 'hover:bg-[#FFF8EC] text-[#1A2E05]'
                        } ${!o.is_active ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <span className="truncate">{o.name}</span>
                        {active && <span className="text-[10px] text-[#3F6212]">Active</span>}
                      </button>
                    );
                  })}
                </div>
                <Link
                  href="/outlets"
                  onClick={() => setShowOutletMenu(false)}
                  className="block mt-2 pt-2 border-t border-[#E3E7DF] text-center text-[11px] font-semibold text-[#3F6212] hover:underline"
                >
                  Manage Outlets & Logins →
                </Link>
              </div>
            )}
          </div>
        )}
        {/* Live Clock */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-[#FFF8EC] border border-[#E3E7DF] rounded-lg text-xs font-mono text-[#1A2E05]">
          <Clock className="w-3.5 h-3.5 text-[#3F6212]" />
          <span>{time || '--:--:--'}</span>
        </div>

        {/* GST Status Chip */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-[#FFF8EC] border border-[#E3E7DF] text-[#4D5547] rounded-md text-xs font-medium">
          <span className={`w-1.5 h-1.5 rounded-full ${settings.gstin?.trim() ? 'bg-[#65A30D]' : 'bg-amber-500'}`} />
          <span>GSTIN: {settings.gstin?.trim() ? settings.gstin : 'Not Added'}</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-zinc-200 p-3 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-100">
                <span className="font-semibold text-xs text-zinc-900">Notifications</span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={clearNotifications}
                      className="text-[10px] text-amber-700 hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                  <button onClick={() => setShowNotifications(false)} className="text-zinc-400 hover:text-zinc-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {announcements.map((a) => {
                  const isDismissed = dismissedAnnouncementIds.includes(a.id);
                  return (
                    <div
                      key={`ann-${a.id}`}
                      onClick={() => dismissAnnouncement(a.id)}
                      className={`p-2.5 rounded-lg text-xs transition-colors cursor-pointer border ${
                        isDismissed
                          ? 'bg-zinc-50 border-zinc-100 text-zinc-500'
                          : 'bg-purple-50/70 border-purple-200 text-zinc-900'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Megaphone className="w-4 h-4 text-[#7A242B] flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="font-bold text-xs leading-tight">{a.title}</p>
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-amber-100 text-amber-900">
                              Update
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-600 mt-0.5">{a.message}</p>
                          <span className="text-[9px] text-zinc-400 block mt-1">
                            {new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {notifications.length === 0 && announcements.length === 0 ? (
                  <p className="text-xs text-zinc-400 text-center py-4">No recent notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={`p-2.5 rounded-lg text-xs transition-colors cursor-pointer border ${
                        n.is_read
                          ? 'bg-zinc-50 border-zinc-100 text-zinc-500'
                          : 'bg-amber-50/60 border-amber-200 text-zinc-800'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {n.type === 'low_stock' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-xs leading-tight">{n.title}</p>
                          <p className="text-[11px] text-zinc-600 mt-0.5">{n.message}</p>
                          <span className="text-[9px] text-zinc-400 block mt-1">
                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
    {(currentProfile?.role === 'super_admin' || currentProfile?.role === 'manager') &&
      pathname !== '/subscription' &&
      (!settings.gstin?.trim() ||
        !settings.fssai_lic_no?.trim() ||
        !settings.address?.trim() ||
        !settings.phone?.trim() ||
        currentProfile?.has_password === false) && (
        <div className="bg-amber-600 text-white px-4 py-2 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-100" />
            <p className="truncate">
              <span className="font-bold mr-1.5">Complete Your Cafe Profile:</span>
              <span className="text-white/95">
                Please add your{' '}
                {[
                  !settings.phone?.trim() ? 'Phone Number' : null,
                  !settings.gstin?.trim() ? 'GSTIN' : null,
                  !settings.fssai_lic_no?.trim() ? 'FSSAI Number' : null,
                  !settings.address?.trim() ? 'Store Address' : null,
                  currentProfile?.has_password === false ? 'Login Password' : null,
                ]
                  .filter(Boolean)
                  .join(', ')}{' '}
                for official GST invoices &amp; email login.
              </span>
            </p>
          </div>
          <Link
            href="/settings"
            className="shrink-0 bg-white text-amber-900 hover:bg-amber-50 font-bold px-2.5 py-1 rounded-md text-[11px] transition-colors"
          >
            Complete Profile →
          </Link>
        </div>
      )}
    {unreadAnnouncements.length > 0 && (
      <div className="bg-[#1A2E05] text-white px-4 py-2 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="w-3.5 h-3.5 shrink-0 text-[#ECFCCB]" />
          <p className="truncate">
            <span className="font-extrabold mr-1.5">{unreadAnnouncements[0].title}:</span>
            <span className="text-white/90">{unreadAnnouncements[0].message}</span>
          </p>
        </div>
        <button
          onClick={() => dismissAnnouncement(unreadAnnouncements[0].id)}
          className="text-white/80 hover:text-white shrink-0 p-0.5 rounded cursor-pointer"
          title="Dismiss announcement"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )}
    </>
  );
}

