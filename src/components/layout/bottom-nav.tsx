'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Coffee, UtensilsCrossed, ChefHat, Grid, Menu } from 'lucide-react';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { useUiStore } from '@/lib/store/ui-store';
import { cn } from '@/lib/utils';

export function BottomNav() {
  const pathname = usePathname();
  const { orders } = useCafeStore();
  const { tenant, currentProfile } = useAuthStore();
  const { toggleMobileSidebar } = useUiStore();

  const hasFutureTrial = Boolean(
    (tenant as any)?.trial_ends_at && new Date((tenant as any).trial_ends_at).getTime() > Date.now()
  );
  const isOnboardingPaywall =
    pathname === '/subscription' &&
    ((tenant as any)?.subscription_status === 'canceled' ||
      ((tenant as any)?.subscription_status === 'paused' && !hasFutureTrial));

  // Hide on customer pages, landing page, unpaid onboarding and SaaS auth/admin pages
  if (
    isOnboardingPaywall ||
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
    pathname === '/reset-password'
  ) {
    return null;
  }

  const preparingCount = orders.filter(
    (o) => o.order_status === 'preparing' || o.order_status === 'confirmed'
  ).length;

  const unpaidCount = orders.filter(
    (o) => o.payment_status === 'unpaid' && o.order_status !== 'cancelled'
  ).length;

  const role = currentProfile?.role || 'cashier';

  const navItems = [
    {
      title: 'POS',
      href: '/pos',
      icon: Coffee,
      highlight: true,
      roles: ['super_admin', 'manager', 'cashier', 'waiter'],
    },
    {
      title: 'Orders',
      href: '/orders',
      icon: UtensilsCrossed,
      badge: unpaidCount > 0 ? unpaidCount : undefined,
      badgeColor: 'bg-[#3F6212]',
      roles: ['super_admin', 'manager', 'cashier'],
    },
    {
      title: 'Kitchen',
      href: '/kitchen',
      icon: ChefHat,
      badge: preparingCount > 0 ? preparingCount : undefined,
      badgeColor: 'bg-rose-500',
      roles: ['super_admin', 'manager', 'cashier', 'kitchen_staff'],
    },
    {
      title: 'Tables',
      href: '/tables',
      icon: Grid,
      roles: ['super_admin', 'manager', 'cashier'],
    },
  ].filter((item) => item.roles.includes(role));

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E3E7DF] px-2 py-1 flex items-center justify-around select-none">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all relative',
              isActive
                ? 'text-[#3F6212] font-semibold'
                : 'text-[#656D5E] hover:text-[#1A2E05]'
            )}
          >
            <div className="relative">
              <Icon
                className={cn(
                  'w-5 h-5 transition-transform',
                  isActive ? 'scale-105 text-[#3F6212]' : 'text-[#656D5E]'
                )}
              />
              {item.badge && (
                <span
                  className={cn(
                    'absolute -top-1 -right-2 text-[9px] text-white font-bold px-1 rounded-full leading-tight min-w-[14px] text-center',
                    item.badgeColor
                  )}
                >
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight">{item.title}</span>
            {isActive && (
              <span className="w-1 h-1 rounded-full bg-[#3F6212] mt-0.5" />
            )}
          </Link>
        );
      })}

      {/* More / Menu Drawer Toggle */}
      <button
        onClick={toggleMobileSidebar}
        className="flex flex-col items-center justify-center py-1 px-3 rounded-xl text-zinc-500 hover:text-zinc-900 transition-all"
        title="More Management Tools"
      >
        <Menu className="w-5 h-5 text-zinc-500" />
        <span className="text-[10px] mt-0.5 tracking-tight">More</span>
      </button>
    </nav>
  );
}

