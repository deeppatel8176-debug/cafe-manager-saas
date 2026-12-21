'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Coffee,
  LayoutDashboard,
  UtensilsCrossed,
  ChefHat,
  Grid,
  BookOpen,
  Receipt,
  BarChart3,
  Settings,
  Users,
  Bell,
  ArrowRightLeft,
  X,
  LogOut,
  Gift,
  Crown,
  Building2,
  CreditCard,
} from 'lucide-react';
import { logoutAction } from '@/app/(auth)/actions';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/lib/store/auth-store';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useUiStore } from '@/lib/store/ui-store';
import { UserRole } from '@/types';

export function Sidebar() {
  const pathname = usePathname();
  const { currentProfile, tenant, switchUser } = useAuthStore();
  const { settings, orders, customers } = useCafeStore();
  const { isMobileSidebarOpen, closeMobileSidebar } = useUiStore();
  const activePlan = String((tenant as any)?.plan || '').toLowerCase();

  const hasFutureTrial = Boolean(
    (tenant as any)?.trial_ends_at && new Date((tenant as any).trial_ends_at).getTime() > Date.now()
  );
  const isOnboardingPaywall =
    pathname === '/subscription' &&
    ((tenant as any)?.subscription_status === 'canceled' ||
      ((tenant as any)?.subscription_status === 'paused' && !hasFutureTrial));

  // Hide staff sidebar on customer-facing pages, landing page, unpaid onboarding and SaaS auth/admin pages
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
    pathname === '/reset-password' ||
    pathname === '/privacy-policy' ||
    pathname === '/terms'
  ) {
    return null;
  }

  const preparingCount = orders.filter((o) => o.order_status === 'preparing' || o.order_status === 'confirmed').length;

  const role = currentProfile?.role || 'cashier';

  const navItems = [
    {
      title: 'POS Terminal',
      href: '/pos',
      icon: Coffee,
      shortcut: 'F2',
      roles: ['super_admin', 'manager', 'cashier', 'waiter'],
      highlight: true,
    },
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Live Orders',
      href: '/orders',
      icon: UtensilsCrossed,
      badge: preparingCount > 0 ? preparingCount : undefined,
      badgeColor: 'bg-[#3F6212]',
      roles: ['super_admin', 'manager', 'cashier'],
    },
    {
      title: 'Kitchen (KDS)',
      href: '/kitchen',
      icon: ChefHat,
      badge: preparingCount > 0 ? `${preparingCount} KOT` : undefined,
      badgeColor: 'bg-[#1A2E05]',
      roles: ['super_admin', 'manager', 'cashier', 'kitchen_staff'],
    },
    {
      title: 'Table Management',
      href: '/tables',
      icon: Grid,
      roles: ['super_admin', 'manager', 'cashier'],
    },
    {
      title: 'Menu Catalog',
      href: '/menu',
      icon: BookOpen,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Daily Expenses',
      href: '/expenses',
      icon: Receipt,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Customers (CRM)',
      href: '/customers',
      icon: Users,
      badge: customers.length > 0 ? customers.length : undefined,
      badgeColor: 'bg-[#656D5E]',
      roles: ['super_admin', 'manager', 'cashier'],
    },
    {
      title: 'Loyalty Points',
      href: '/loyalty',
      icon: Gift,
      proBadge: true,
      proOnly: true,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Branches',
      href: '/outlets',
      icon: Building2,
      roles: ['super_admin', 'manager'],
      enterpriseOnly: true,
    },
    {
      title: 'Reports & GST',
      href: '/reports',
      icon: BarChart3,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Subscription',
      href: '/subscription',
      icon: CreditCard,
      roles: ['super_admin', 'manager'],
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: Settings,
      roles: ['super_admin', 'manager'],
    },
  ];

  const allowedNav = navItems.filter(
    (item) =>
      item.roles.includes(role) &&
      (!(item as any).enterpriseOnly || activePlan === 'enterprise') &&
      (!(item as any).proOnly || activePlan === 'pro' || activePlan === 'enterprise')
  );

  const roleLabels: Record<UserRole, { label: string; badgeClass: string }> = {
    super_admin: { label: 'Admin', badgeClass: 'bg-purple-100 text-purple-800 border-purple-300' },
    manager: { label: 'Store Manager', badgeClass: 'bg-blue-100 text-blue-800 border-blue-300' },
    cashier: { label: 'Cashier Staff', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    kitchen_staff: { label: 'Kitchen Chef', badgeClass: 'bg-amber-100 text-amber-800 border-amber-300' },
    waiter: { label: 'Waiter (POS)', badgeClass: 'bg-[#ECFCCB] text-[#3F6212] border-[#D9F99D]' },
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div
          onClick={closeMobileSidebar}
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'bg-white border-r border-[#E3E7DF] flex flex-col h-screen select-none transition-transform duration-200 ease-in-out',
          // Desktop fixed sidebar
          'hidden md:flex md:w-64 md:flex-shrink-0 md:sticky md:top-0 md:translate-x-0 z-30',
          // Mobile slide-over drawer
          isMobileSidebarOpen
            ? 'flex fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 translate-x-0 shadow-xl'
            : ''
        )}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-[#E3E7DF] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#F7F8F5] border border-[#E3E7DF] overflow-hidden flex items-center justify-center shrink-0">
              <img
                src={settings.logo_url || '/logo.png'}
                alt={settings.cafe_name || 'Cafe Logo'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="overflow-hidden">
              <h1 className="font-semibold text-sm tracking-tight text-[#1A2E05] truncate">
                {settings.cafe_name || 'CafeSync Manager'}
              </h1>
              <p className="text-[11px] text-[#656D5E] flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#65A30D]" />
                GST: {settings.gstin ? 'Verified' : 'Unregistered'}
              </p>
            </div>
          </div>

          {/* Close button on mobile drawer */}
          <button
            onClick={closeMobileSidebar}
            className="md:hidden p-1.5 rounded-lg text-[#656D5E] hover:text-[#1A2E05] hover:bg-[#F7F8F5] transition-colors"
            title="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      {/* Current Session / Role Pill */}
      <div className="px-3 pt-3 pb-2">
        <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-lg p-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold tracking-wider text-[#656D5E] uppercase">
              Current Session
            </span>
            <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded border', roleLabels[role]?.badgeClass || roleLabels.cashier.badgeClass)}>
              {roleLabels[role]?.label || role}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#1A2E05] truncate mb-1.5">
            {currentProfile?.full_name || 'Staff Member'}
          </p>

          {(role === 'super_admin' || role === 'manager') ? (
            <Link
              href="/settings?tab=staff"
              onClick={closeMobileSidebar}
              className="flex items-center justify-between text-[11px] font-medium text-[#3F6212] hover:underline pt-1 border-t border-[#E3E7DF]"
            >
              <span>Manage Staff Logins</span>
              <span>→</span>
            </Link>
          ) : (
            <p className="text-[10px] text-[#656D5E] pt-1 border-t border-[#E3E7DF]">
              Role-locked login session
            </p>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {allowedNav.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMobileSidebar}
              className={cn(
                'flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors group',
                isActive
                  ? item.highlight
                    ? 'bg-[#3F6212] text-white'
                    : 'bg-[#ECFCCB] text-[#3F6212] font-semibold'
                  : item.highlight
                  ? 'bg-[#F7F8F5] text-[#3F6212] hover:bg-[#ECFCCB]/70 border border-[#E3E7DF]'
                  : 'text-[#656D5E] hover:bg-[#F7F8F5] hover:text-[#1A2E05]'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    'h-4 w-4 transition-colors',
                    isActive ? (item.highlight ? 'text-white' : 'text-[#3F6212]') : 'text-[#656D5E] group-hover:text-[#1A2E05]'
                  )}
                />
                <span>{item.title}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.shortcut && (
                  <kbd
                    className={cn(
                      'text-[9px] px-1.5 py-0.5 rounded font-mono border',
                      isActive && item.highlight
                        ? 'border-[#65A30D] bg-[#365314] text-[#ECFCCB]'
                        : 'border-[#E3E7DF] bg-[#F7F8F5] text-[#656D5E]'
                    )}
                  >
                    {item.shortcut}
                  </kbd>
                )}
                {(item as any).proBadge && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#ECFCCB] text-[#3F6212] border border-[#D9F99D]">
                    <Crown className="w-2.5 h-2.5" />PRO
                  </span>
                )}
                {item.badge && (
                  <span
                    className={cn(
                      'text-[10px] text-white font-semibold px-1.5 py-0.2 rounded-full leading-tight',
                      item.badgeColor
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Footer Info & Sign Out */}
      <div className="p-3 border-t border-[#E3E7DF] text-[11px] text-[#656D5E] flex flex-col gap-2 bg-[#F7F8F5]/60">
        <div className="flex items-center justify-end">
          <span className="flex items-center gap-1 text-emerald-600 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Online
          </span>
        </div>
        <form
          action={logoutAction}
          onSubmit={() => {
            if (typeof window !== 'undefined') {
              try {
                localStorage.removeItem('saas-cafe-management-store-v2');
                localStorage.removeItem('saas-cafe-auth-session-v2');
                localStorage.removeItem('petpooja-cart-store-v2');
                localStorage.removeItem('tenant_plan');
              } catch {}
            }
          }}
        >
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </aside>
  </>
  );
}

