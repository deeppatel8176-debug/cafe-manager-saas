'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Lock,
  Crown,
  CheckCircle2,
  ChevronRight,
  ArrowRightLeft,
  KeyRound,
  Mail,
  User,
  Phone,
  MapPin,
  Store,
  RefreshCw,
  X,
  AlertCircle,
  Power,
  Grid,
  ShoppingBag,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store/auth-store';
import { useCafeStore } from '@/lib/store/cafe-store';

interface OutletItem {
  id: string;
  name: string;
  slug: string;
  plan: string;
  is_active: boolean;
  parent_tenant_id: string | null;
  contact_email?: string;
  contact_phone?: string;
  created_at: string;
  total_tables: number;
  total_orders: number;
  login_id?: string;
  login_name?: string;
  login_email?: string;
  login_username?: string;
  login_active?: boolean;
}

function UpgradeLocked() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <div className="max-w-md text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 border-2 border-[#D9F99D] flex items-center justify-center">
          <Lock className="w-9 h-9 text-[#3F6212]" />
        </div>
        <div className="inline-flex items-center gap-1.5 bg-[#ECFCCB] text-[#3F6212] text-xs font-semibold px-3 py-1 rounded-full border border-[#D9F99D] mb-4">
          <Crown className="w-3.5 h-3.5" />
          Multi-Outlet Chain Plan
        </div>
        <h1 className="text-2xl font-bold text-[#1A2E05] mb-3">Multi-Outlet Logins</h1>
        <p className="text-[#656D5E] text-sm leading-relaxed mb-6">
          Run 3 to 4 cafe branches under one subscription! Give each outlet its own separate login,
          independent POS, tables, menu, and switch between branches in 1 click.
        </p>
        <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl p-4 mb-6 text-left space-y-2">
          {[
            'Up to 4 separate Outlet Logins (Email + Password)',
            'Independent POS, Tables, KDS & GST Reports per outlet',
            'Instant 1-click Outlet Switcher in top header',
            'Centralized control & password management',
            'Includes all Pro features + Loyalty Points Program',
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
          Upgrade to Multi-Outlet Chain
          <ChevronRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

export default function OutletsPage() {
  const { tenant } = useAuthStore();
  const [outlets, setOutlets] = useState<OutletItem[]>([]);
  const [currentTenantId, setCurrentTenantId] = useState<string>('');
  const [plan, setPlan] = useState<string | null>(tenant?.plan || null);
  const [maxOutlets, setMaxOutlets] = useState<number>(4);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Outlet Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [outletName, setOutletName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<OutletItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Switching state
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const loadOutlets = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/outlets', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load outlets');
      } else {
        setOutlets(data.outlets || []);
        setCurrentTenantId(data.currentTenantId || '');
        setPlan(data.plan || tenant?.plan || 'starter');
        setMaxOutlets(Number(data.maxOutlets) || 4);
      }
    } catch {
      setError('Network error loading outlets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOutlets();
  }, []);

  const handleCreateOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/outlets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outletName, managerName, email, password, phone, address }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to create outlet');
      } else {
        setShowAddModal(false);
        setOutletName('');
        setManagerName('');
        setEmail('');
        setPassword('');
        setPhone('');
        setAddress('');
        await loadOutlets();
      }
    } catch {
      setFormError('Network error creating outlet.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchOutlet = async (outletId: string) => {
    if (outletId === currentTenantId) return;
    setSwitchingId(outletId);
    try {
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
        window.location.href = '/dashboard';
      }
    } finally {
      setSwitchingId(null);
    }
  };

  const handleToggleActive = async (outlet: OutletItem) => {
    await fetch('/api/outlets', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outletId: outlet.id, isActive: !outlet.is_active }),
    });
    await loadOutlets();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError('');
    setResetSuccess('');
    const res = await fetch('/api/outlets', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outletId: resetTarget.id, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetError(data.error || 'Failed to update password');
    } else {
      setResetSuccess('Password updated successfully!');
      setNewPassword('');
      setTimeout(() => {
        setResetTarget(null);
        setResetSuccess('');
      }, 1000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <RefreshCw className="w-6 h-6 animate-spin text-[#3F6212]" />
      </div>
    );
  }

  if (plan !== 'enterprise') {
    return <UpgradeLocked />;
  }

  const remaining = Math.max(0, maxOutlets - outlets.length);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#1A2E05]">Branches &amp; Logins</h1>
            <Badge className="bg-[#ECFCCB] text-[#1A2E05] border-[#D9F99D]">
              {outlets.length} / {maxOutlets} Branches
            </Badge>
          </div>
          <p className="text-sm text-[#656D5E] mt-1">
            Generate up to {maxOutlets} separate branch logins and switch between branches anytime.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError('');
            setShowAddModal(true);
          }}
          disabled={remaining <= 0}
          className="bg-[#3F6212] hover:bg-[#365314] text-white"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Generate Branch Login ({remaining} left)
        </Button>
      </div>

      {/* Quota Bar */}
      <Card className="border-[#E3E7DF] bg-[#F7F8F5]/40">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#ECFCCB] border border-[#E3E7DF] flex items-center justify-center text-[#3F6212]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1A2E05]">
                Multi-Outlet Chain License Active
              </p>
              <p className="text-xs text-[#656D5E]">
                {outlets.length} of {maxOutlets} outlet logins configured. Each outlet gets its own POS, tables, menu, and staff login.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-48">
            <div className="h-2 rounded-full bg-[#D9F99D]/70 overflow-hidden">
              <div
                className="h-full bg-[#3F6212] rounded-full transition-all"
                style={{ width: `${Math.min(100, (outlets.length / maxOutlets) * 100)}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Outlets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {outlets.map((outlet, idx) => {
          const isCurrent = outlet.id === currentTenantId;
          const isHQ = !outlet.parent_tenant_id;

          return (
            <Card
              key={outlet.id}
              className={`transition-all ${
                isCurrent
                  ? 'border-2 border-[#3F6212] shadow-md bg-white'
                  : 'border-[#E3E7DF] bg-white hover:border-[#D9F99D]'
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base font-bold text-[#1A2E05]">
                        {outlet.name}
                      </CardTitle>
                      {isHQ && (
                        <Badge className="bg-[#ECFCCB] text-[#1A2E05] border-[#D9F99D] text-[10px]">
                          Main HQ
                        </Badge>
                      )}
                      {!isHQ && (
                        <Badge className="bg-zinc-100 text-zinc-700 border-[#E3E7DF] text-[10px]">
                          Outlet #{idx + 1}
                        </Badge>
                      )}
                      {isCurrent && (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                          Active Session
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs mt-1">
                      Slug: /{outlet.slug}
                    </CardDescription>
                  </div>

                  <Badge
                    className={
                      outlet.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }
                  >
                    {outlet.is_active ? 'Active' : 'Disabled'}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Login Info */}
                <div className="bg-[#F7F8F5] border border-[#E3E7DF]/80 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#656D5E] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Login Email
                    </span>
                    <span className="font-semibold text-[#1A2E05]">
                      {outlet.login_email || outlet.contact_email || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#656D5E] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> Manager
                    </span>
                    <span className="font-medium text-zinc-800">
                      {outlet.login_name || 'Outlet Admin'}
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] flex items-center gap-2">
                    <Grid className="w-4 h-4 text-[#3F6212]" />
                    <div>
                      <span className="text-[#656D5E] block text-[10px]">Tables</span>
                      <span className="font-bold text-[#1A2E05]">{outlet.total_tables}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#3F6212]" />
                    <div>
                      <span className="text-[#656D5E] block text-[10px]">Orders</span>
                      <span className="font-bold text-[#1A2E05]">{outlet.total_orders}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={isCurrent ? 'outline' : 'primary'}
                    disabled={isCurrent || !outlet.is_active || switchingId === outlet.id}
                    onClick={() => handleSwitchOutlet(outlet.id)}
                    className="flex-1 text-xs"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
                    {isCurrent
                      ? 'Currently Viewing'
                      : switchingId === outlet.id
                      ? 'Switching...'
                      : 'Switch to Outlet'}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setResetTarget(outlet);
                      setNewPassword('');
                      setResetError('');
                      setResetSuccess('');
                    }}
                    className="text-xs"
                    title="Reset Outlet Login Password"
                  >
                    <KeyRound className="w-3.5 h-3.5 mr-1" />
                    Password
                  </Button>

                  {!isHQ && !isCurrent && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleActive(outlet)}
                      className={`text-xs ${
                        outlet.is_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                      title={outlet.is_active ? 'Disable Outlet' : 'Enable Outlet'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add Outlet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs">
          <form
            onSubmit={handleCreateOutlet}
            className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 space-y-4 border border-[#E3E7DF]"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <div>
                <h3 className="font-bold text-base text-[#1A2E05]">Create New Outlet Login</h3>
                <p className="text-xs text-[#656D5E]">
                  This creates a new branch with its own login credentials.
                </p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-zinc-400 hover:text-[#656D5E]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-zinc-700 block mb-1">Outlet / Branch Name *</label>
                <div className="relative">
                  <Store className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={outletName}
                    onChange={(e) => setOutletName(e.target.value)}
                    placeholder="e.g. Pie Cafe - Satellite Branch"
                    className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">Branch Manager Name *</label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    placeholder="e.g. Rahul Patel"
                    className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">Outlet Login Email *</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. branch2@piecafe.com"
                    className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">Outlet Login Password *</label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">Phone</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">Address / City</label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Ahmedabad"
                      className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting} className="bg-[#3F6212] text-white">
                {submitting ? 'Creating...' : 'Create Outlet Login'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs">
          <form
            onSubmit={handleResetPassword}
            className="bg-white rounded-3xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-[#E3E7DF]"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <div>
                <h3 className="font-bold text-sm text-[#1A2E05]">Reset Outlet Password</h3>
                <p className="text-xs text-[#656D5E]">{resetTarget.name} ({resetTarget.login_email})</p>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="text-zinc-400 hover:text-[#656D5E]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{resetError}</p>}
            {resetSuccess && <p className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded-lg">{resetSuccess}</p>}

            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#3F6212] text-white">
                Save Password
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
