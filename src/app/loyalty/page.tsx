'use client';

import React, { useState, useMemo } from 'react';
import {
  Gift,
  Star,
  TrendingUp,
  Users,
  Award,
  Crown,
  Lock,
  Settings2,
  Save,
  CheckCircle2,
  Sparkles,
  IndianRupee,
  BarChart3,
  ArrowUpRight,
  Search,
  ChevronRight,
  Zap,
  RefreshCw,
  Medal,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { formatCurrency } from '@/lib/utils';

// ─── Plan check hook ────────────────────────────────────────────────────────
function usePlanCheck() {
  const { tenant } = useAuthStore();
  const [plan, setPlan] = React.useState<string | null>(tenant?.plan || null);
  const [loading, setLoading] = React.useState(!tenant);

  React.useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        const actualPlan = data?.tenant?.plan || localStorage.getItem('tenant_plan') || 'starter';
        setPlan(actualPlan);
      })
      .catch(() => {
        setPlan(tenant?.plan || 'starter');
      })
      .finally(() => setLoading(false));
  }, [tenant]);

  return { plan, loading, isPro: plan === 'pro' || plan === 'enterprise' };
}

// ─── Upgrade locked screen ─────────────────────────────────────────────────
function UpgradeLocked() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <div className="max-w-md text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 border-2 border-[#D9F99D] flex items-center justify-center">
          <Lock className="w-9 h-9 text-[#3F6212]" />
        </div>
        <div className="inline-flex items-center gap-1.5 bg-[#ECFCCB] text-[#3F6212] text-xs font-semibold px-3 py-1 rounded-full border border-[#D9F99D] mb-4">
          <Crown className="w-3.5 h-3.5" />
          PRO Feature
        </div>
        <h1 className="text-2xl font-bold text-[#1A2E05] mb-3">Loyalty Points Program</h1>
        <p className="text-[#656D5E] text-sm leading-relaxed mb-6">
          Reward your repeat customers with loyalty points! Automatically earn points on every order,
          let customers redeem them on future visits, and watch your retention soar.
        </p>
        <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl p-4 mb-6 text-left space-y-2">
          {[
            'Auto earn points on every order',
            'Redeem points at POS checkout',
            'VIP tier badges (Silver / Gold / Platinum)',
            'Birthday bonus points',
            'Full loyalty analytics dashboard',
          ].map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-zinc-700">
              <CheckCircle2 className="w-4 h-4 text-[#3F6212] shrink-0" />
              {f}
            </div>
          ))}
        </div>
        <a
          href="/subscription"
          className="inline-flex items-center gap-2 bg-[#3F6212] hover:bg-[#6a1f26] text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-md"
        >
          <Crown className="w-4 h-4" />
          Upgrade to Pro Plan
          <ChevronRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

// ─── Main Loyalty Page ─────────────────────────────────────────────────────
export default function LoyaltyPage() {
  const { settings, updateSettings, customers, orders } = useCafeStore();
  const { currentProfile } = useAuthStore();
  const { isPro, loading: planLoading } = usePlanCheck();

  // Settings state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings'>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Loyalty config (from settings or defaults)
  const [loyaltyEnabled, setLoyaltyEnabled] = useState(settings.loyalty_enabled ?? true);
  const [pointsPer100, setPointsPer100] = useState(settings.loyalty_points_per_100 ?? 10);
  const [redemptionValue, setRedemptionValue] = useState(settings.loyalty_redemption_value ?? 0.1);
  const [minRedemption, setMinRedemption] = useState(settings.loyalty_min_redemption ?? 1000);
  const [maxRedemptionPct, setMaxRedemptionPct] = useState(settings.loyalty_max_redemption_pct ?? 50);
  const [expiryDays, setExpiryDays] = useState(settings.loyalty_expiry_days ?? 365);
  const [welcomeBonus, setWelcomeBonus] = useState(settings.loyalty_welcome_bonus ?? 20);

  // ── Computed analytics ──────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalPoints = customers.reduce((s, c) => s + (c.loyalty_points || 0), 0);
    const activeMembers = customers.filter((c) => (c.loyalty_points || 0) > 0).length;
    const paidOrders = orders.filter((o) => o.payment_status === 'paid');
    const totalRevenue = paidOrders.reduce((s, o) => s + o.total_amount, 0);
    const pointsValue = totalPoints * (settings.loyalty_redemption_value ?? 0.1);

    // Tier breakdown
    const platinum = customers.filter((c) => (c.loyalty_points || 0) >= 1000).length;
    const gold = customers.filter((c) => (c.loyalty_points || 0) >= 500 && (c.loyalty_points || 0) < 1000).length;
    const silver = customers.filter((c) => (c.loyalty_points || 0) >= 100 && (c.loyalty_points || 0) < 500).length;
    const bronze = customers.filter((c) => (c.loyalty_points || 0) > 0 && (c.loyalty_points || 0) < 100).length;

    return { totalPoints, activeMembers, totalRevenue, pointsValue, platinum, gold, silver, bronze };
  }, [customers, orders, settings.loyalty_redemption_value]);

  // ── Sorted leaderboard ──────────────────────────────────────────────────
  const leaderboard = useMemo(() => {
    return [...customers]
      .filter((c) => (c.loyalty_points || 0) > 0)
      .sort((a, b) => (b.loyalty_points || 0) - (a.loyalty_points || 0))
      .filter(
        (c) =>
          !searchQuery ||
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.phone.includes(searchQuery)
      )
      .slice(0, 50);
  }, [customers, searchQuery]);

  // ── Tier helper ──────────────────────────────────────────────────────────
  const getTier = (pts: number): { label: string; color: string; bg: string; icon: React.ReactNode } => {
    if (pts >= 1000) return { label: 'Platinum', color: 'text-purple-700', bg: 'bg-purple-100', icon: <Crown className="w-3.5 h-3.5" /> };
    if (pts >= 500) return { label: 'Gold', color: 'text-[#3F6212]', bg: 'bg-[#ECFCCB]', icon: <Medal className="w-3.5 h-3.5" /> };
    if (pts >= 100) return { label: 'Silver', color: 'text-[#656D5E]', bg: 'bg-zinc-100', icon: <Star className="w-3.5 h-3.5" /> };
    return { label: 'Bronze', color: 'text-[#3F6212]', bg: 'bg-orange-100', icon: <Award className="w-3.5 h-3.5" /> };
  };

  // ── Save settings ────────────────────────────────────────────────────────
  const handleSaveSettings = () => {
    updateSettings({
      loyalty_enabled: loyaltyEnabled,
      loyalty_points_per_100: pointsPer100,
      loyalty_redemption_value: redemptionValue,
      loyalty_min_redemption: minRedemption,
      loyalty_max_redemption_pct: maxRedemptionPct,
      loyalty_expiry_days: expiryDays,
      loyalty_welcome_bonus: welcomeBonus,
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  if (planLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <RefreshCw className="w-6 h-6 animate-spin text-[#4D7C0F]" />
      </div>
    );
  }

  if (!isPro) return <UpgradeLocked />;

  const isAdmin = currentProfile?.role === 'super_admin' || currentProfile?.role === 'manager';

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-[#1A2E05]">Loyalty Points Program</h1>
            <span className="inline-flex items-center gap-1 bg-[#ECFCCB] text-[#3F6212] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#D9F99D]">
              <Crown className="w-3 h-3" /> PRO
            </span>
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${loyaltyEnabled ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-zinc-100 text-[#656D5E] border-zinc-300'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${loyaltyEnabled ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
              {loyaltyEnabled ? 'Active' : 'Paused'}
            </span>
          </div>
          <p className="text-sm text-[#656D5E]">Reward loyal customers — earn points, redeem at checkout</p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-zinc-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'dashboard' ? 'bg-white text-[#1A2E05] shadow-sm' : 'text-[#656D5E] hover:text-zinc-700'}`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Dashboard
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'settings' ? 'bg-white text-[#1A2E05] shadow-sm' : 'text-[#656D5E] hover:text-zinc-700'}`}
            >
              <Settings2 className="w-3.5 h-3.5" /> Settings
            </button>
          )}
        </div>
      </div>

      {/* ═════════════ DASHBOARD TAB ═════════════ */}
      {activeTab === 'dashboard' && (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="border-[#E3E7DF]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#656D5E] font-medium">Total Points Issued</span>
                  <Sparkles className="w-4 h-4 text-[#4D7C0F]" />
                </div>
                <p className="text-2xl font-bold text-[#1A2E05]">{stats.totalPoints.toLocaleString()}</p>
                <p className="text-xs text-zinc-400 mt-1">≈ {formatCurrency(stats.pointsValue)} value</p>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7DF]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#656D5E] font-medium">Loyalty Members</span>
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
                <p className="text-2xl font-bold text-[#1A2E05]">{stats.activeMembers}</p>
                <p className="text-xs text-zinc-400 mt-1">of {customers.length} total customers</p>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7DF]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#656D5E] font-medium">Earn Rate</span>
                  <Zap className="w-4 h-4 text-emerald-500" />
                </div>
                <p className="text-2xl font-bold text-[#1A2E05]">{settings.loyalty_points_per_100 ?? 10}</p>
                <p className="text-xs text-zinc-400 mt-1">pts per ₹100 spent</p>
              </CardContent>
            </Card>

            <Card className="border-[#E3E7DF]">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#656D5E] font-medium">Redeem Rate</span>
                  <IndianRupee className="w-4 h-4 text-purple-500" />
                </div>
                <p className="text-2xl font-bold text-[#1A2E05]">₹{settings.loyalty_redemption_value ?? 0.5}</p>
                <p className="text-xs text-zinc-400 mt-1">per point redeemed</p>
              </CardContent>
            </Card>
          </div>

          {/* Tier Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Platinum', count: stats.platinum, threshold: '1000+', color: 'bg-purple-50 border-purple-200', badge: 'text-purple-700', icon: <Crown className="w-5 h-5 text-purple-500" /> },
              { label: 'Gold', count: stats.gold, threshold: '500–999', color: 'bg-[#F7F8F5] border-[#E3E7DF]', badge: 'text-[#3F6212]', icon: <Medal className="w-5 h-5 text-[#4D7C0F]" /> },
              { label: 'Silver', count: stats.silver, threshold: '100–499', color: 'bg-[#F7F8F5] border-[#E3E7DF]', badge: 'text-[#656D5E]', icon: <Star className="w-5 h-5 text-zinc-400" /> },
              { label: 'Bronze', count: stats.bronze, threshold: '1–99', color: 'bg-[#F7F8F5] border-[#E3E7DF]', badge: 'text-[#3F6212]', icon: <Award className="w-5 h-5 text-orange-400" /> },
            ].map((tier) => (
              <div key={tier.label} className={`rounded-xl border p-4 ${tier.color} flex items-center gap-3`}>
                {tier.icon}
                <div>
                  <p className={`text-lg font-bold ${tier.badge}`}>{tier.count}</p>
                  <p className="text-xs text-[#656D5E]">{tier.label} ({tier.threshold} pts)</p>
                </div>
              </div>
            ))}
          </div>

          {/* Leaderboard */}
          <Card className="border-[#E3E7DF]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#3F6212]" />
                    Top Loyalty Members
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">Ranked by points balance</CardDescription>
                </div>
                <div className="relative w-56">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search customer..."
                    className="pl-8 h-8 text-xs border-[#E3E7DF]"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {leaderboard.length === 0 ? (
                <div className="text-center py-12 text-zinc-400 text-sm">
                  <Gift className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  No loyalty members yet. Points are earned automatically on every order!
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {leaderboard.map((customer, idx) => {
                    const tier = getTier(customer.loyalty_points || 0);
                    const pointsValue = (customer.loyalty_points || 0) * (settings.loyalty_redemption_value ?? 0.5);
                    return (
                      <div key={customer.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#F7F8F5]/80 transition-colors">
                        {/* Rank */}
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${idx === 0 ? 'bg-[#F7F8F5]0 text-white' : idx === 1 ? 'bg-zinc-400 text-white' : idx === 2 ? 'bg-orange-400 text-white' : 'bg-zinc-100 text-[#656D5E]'}`}>
                          {idx + 1}
                        </div>

                        {/* Avatar */}
                        <div className="w-8 h-8 rounded-full bg-[#ECFCCB] flex items-center justify-center text-[#3F6212] font-bold text-sm shrink-0">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-[#1A2E05] truncate">{customer.name}</p>
                            <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${tier.bg} ${tier.color}`}>
                              {tier.icon} {tier.label}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 truncate">{customer.phone} · {customer.total_orders} orders</p>
                        </div>

                        {/* Points */}
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-[#3F6212]">{(customer.loyalty_points || 0).toLocaleString()} pts</p>
                          <p className="text-[10px] text-zinc-400">≈ {formatCurrency(pointsValue)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* How it works */}
          <Card className="border-[#E3E7DF] bg-gradient-to-br from-amber-50/50 to-orange-50/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#3F6212]" /> How Loyalty Points Work
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    step: '1',
                    title: 'Customer Orders',
                    desc: `Customer places an order at POS. Points are automatically calculated based on bill amount.`,
                    icon: <IndianRupee className="w-5 h-5 text-[#3F6212]" />,
                  },
                  {
                    step: '2',
                    title: 'Points Earned',
                    desc: `${settings.loyalty_points_per_100 ?? 10} points per ₹100 spent. Points credited instantly to customer profile.`,
                    icon: <Sparkles className="w-5 h-5 text-[#3F6212]" />,
                  },
                  {
                    step: '3',
                    title: 'Redeem at POS',
                    desc: `Customer redeems points at next visit. 1 pt = ₹${settings.loyalty_redemption_value ?? 0.5}. Discount applied to bill.`,
                    icon: <Gift className="w-5 h-5 text-[#3F6212]" />,
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#ECFCCB] border border-[#E3E7DF] flex items-center justify-center text-[#3F6212] font-bold text-sm shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        {item.icon}
                        <p className="text-xs font-bold text-zinc-800">{item.title}</p>
                      </div>
                      <p className="text-xs text-[#656D5E] leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ═════════════ SETTINGS TAB ═════════════ */}
      {activeTab === 'settings' && isAdmin && (
        <div className="space-y-5">
          {/* Enable toggle */}
          <Card className="border-[#E3E7DF]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#1A2E05] text-sm">Enable Loyalty Program</p>
                  <p className="text-xs text-[#656D5E] mt-0.5">Customers earn & redeem points on every order</p>
                </div>
                <button
                  onClick={() => setLoyaltyEnabled(!loyaltyEnabled)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${loyaltyEnabled ? 'bg-emerald-500' : 'bg-zinc-300'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${loyaltyEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Points Config */}
          <Card className="border-[#E3E7DF]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-[#1A2E05]">Points Configuration</CardTitle>
              <CardDescription className="text-xs">Define how customers earn and redeem points</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Earn rate */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Points Earned per ₹100 Spent
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={pointsPer100}
                      onChange={(e) => setPointsPer100(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">pts / ₹100</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">Customer spends ₹500 → earns {Math.round(pointsPer100 * 5)} pts</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Redemption Value (₹ per point)
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step={0.05}
                      min={0.05}
                      max={10}
                      value={redemptionValue}
                      onChange={(e) => setRedemptionValue(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">₹ per pt</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    10 pts = ₹{(10 * redemptionValue).toFixed(2).replace(/\.00$/, '')} off (1,000 pts = ₹{(1000 * redemptionValue).toFixed(0)} off)
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Minimum Points to Redeem
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      value={minRedemption}
                      onChange={(e) => setMinRedemption(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">pts minimum</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Max Redemption (% of bill)
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={5}
                      max={100}
                      value={maxRedemptionPct}
                      onChange={(e) => setMaxRedemptionPct(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">% of bill max</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">Prevents 100% bill payment via points</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Points Expiry (days)
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">{expiryDays === 0 ? '(Never expires)' : 'days'}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">Set 0 for no expiry</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 mb-1.5 block">
                    Welcome Bonus Points
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      value={welcomeBonus}
                      onChange={(e) => setWelcomeBonus(Number(e.target.value))}
                      className="w-24 h-9 text-sm border-[#E3E7DF]"
                    />
                    <span className="text-xs text-[#656D5E]">pts on first visit</span>
                  </div>
                </div>
              </div>

              {/* Preview summary */}
              <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl p-4">
                <p className="text-xs font-bold text-[#1A2E05] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Program Preview
                </p>
                <div className="text-xs text-[#3F6212] space-y-1 leading-relaxed">
                  <p>✅ Customer spends <strong>₹1,000</strong> → earns <strong>{Math.round(pointsPer100 * 10)} points</strong></p>
                  <p>✅ <strong>100 points</strong> redeemed → <strong>₹{(100 * redemptionValue).toFixed(0)}</strong> discount</p>
                  <p>✅ Minimum to redeem: <strong>{minRedemption} points</strong> (≈ ₹{(minRedemption * redemptionValue).toFixed(0)})</p>
                  <p>✅ Max bill discount via points: <strong>{maxRedemptionPct}%</strong></p>
                  {expiryDays > 0 && <p>✅ Points expire after <strong>{expiryDays} days</strong></p>}
                  {welcomeBonus > 0 && <p>🎁 New customers get <strong>{welcomeBonus} bonus points</strong></p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tier thresholds info */}
          <Card className="border-[#E3E7DF]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-[#1A2E05] flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#3F6212]" /> Customer Tiers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Bronze', range: '1–99 pts', color: 'bg-[#F7F8F5] border-[#E3E7DF] text-[#3F6212]' },
                  { label: 'Silver', range: '100–499 pts', color: 'bg-[#F7F8F5] border-[#E3E7DF] text-zinc-700' },
                  { label: 'Gold', range: '500–999 pts', color: 'bg-[#F7F8F5] border-[#E3E7DF] text-[#3F6212]' },
                  { label: 'Platinum', range: '1000+ pts', color: 'bg-purple-50 border-purple-200 text-purple-700' },
                ].map((t) => (
                  <div key={t.label} className={`rounded-lg border p-3 text-center ${t.color}`}>
                    <p className="font-bold text-sm">{t.label}</p>
                    <p className="text-[11px] opacity-75">{t.range}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-zinc-400 mt-3">Tiers are automatic — customers are promoted based on accumulated points balance.</p>
            </CardContent>
          </Card>

          {/* Save button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSaveSettings}
              className="bg-[#3F6212] hover:bg-[#6a1f26] text-white gap-2"
            >
              {settingsSaved ? (
                <><CheckCircle2 className="w-4 h-4" /> Saved!</>
              ) : (
                <><Save className="w-4 h-4" /> Save Loyalty Settings</>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
