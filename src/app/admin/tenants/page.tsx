'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Search,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Calendar,
  Trash2,
  Plus,
  Clock,
  Sparkles,
  AlertTriangle,
  X,
  CreditCard,
} from 'lucide-react';
import { Tenant } from '@/types/saas';
import {
  getPlatformOverview,
  toggleTenantStatus,
  updateTenantPlan,
  extendTenantTrial,
  deleteTenantAction,
} from '../actions';

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'trial' | 'paid'>('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const data = await getPlatformOverview();
      setTenants(data.tenants || []);
    } catch (err) {
      console.error('Failed to load tenants:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleToggleStatus = async (tenant: Tenant) => {
    setUpdatingId(tenant.id);
    await toggleTenantStatus(tenant.id, tenant.is_active);
    await fetchTenants();
    setUpdatingId(null);
  };

  const handlePlanChange = async (tenantId: string, newPlan: Tenant['plan']) => {
    setUpdatingId(tenantId);
    await updateTenantPlan(tenantId, newPlan);
    await fetchTenants();
    setUpdatingId(null);
  };

  const handleExtendTrial = async (tenantId: string) => {
    setUpdatingId(tenantId);
    await extendTenantTrial(tenantId, 14);
    await fetchTenants();
    setUpdatingId(null);
  };

  const confirmDeleteTenant = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    await deleteTenantAction(deleteTarget.id);
    await fetchTenants();
    setIsDeleting(false);
    setDeleteTarget(null);
  };

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase()) ||
      (t.owner?.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.contact_phone || '').includes(search);

    if (!matchesSearch) return false;

    if (statusFilter === 'active') return t.is_active;
    if (statusFilter === 'suspended') return !t.is_active;
    if (statusFilter === 'trial') return t.plan === 'trial';
    if (statusFilter === 'paid') return t.plan !== 'trial' && t.is_active;

    return true;
  });

  const activeCount = tenants.filter((t) => t.is_active).length;
  const trialCount = tenants.filter((t) => t.plan === 'trial').length;
  const paidCount = tenants.filter((t) => t.is_active && t.plan !== 'trial').length;

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">Tenant Management</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">Control active cafe databases, plans, subscriptions, and trials</p>
        </div>

        <button
          onClick={fetchTenants}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold transition-colors disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Quick Stats Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white border border-[#E3E7DF] rounded-xl shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-[#656D5E] tracking-wider">Total Registered</span>
          <p className="text-xl font-black text-[#1A2E05] mt-0.5">{tenants.length} Cafes</p>
        </div>
        <div className="p-3.5 bg-white border border-emerald-200/80 rounded-xl shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">Active Instances</span>
          <p className="text-xl font-black text-emerald-700 mt-0.5">{activeCount} Running</p>
        </div>
        <div className="p-3.5 bg-white border border-[#E3E7DF]/80 rounded-xl shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-[#3F6212] tracking-wider">Free Trials</span>
          <p className="text-xl font-black text-[#3F6212] mt-0.5">{trialCount} In Trial</p>
        </div>
        <div className="p-3.5 bg-white border border-blue-200/80 rounded-xl shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-blue-700 tracking-wider">Paid Subscribers</span>
          <p className="text-xl font-black text-blue-700 mt-0.5">{paidCount} Paid</p>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by cafe name, slug, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-zinc-300 bg-white text-[#1A2E05] text-xs focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50 focus:border-amber-600 placeholder-zinc-400 shadow-2xs"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="inline-flex items-center gap-1 bg-zinc-100 p-1 rounded-xl self-start sm:self-auto">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'suspended', label: 'Suspended' },
              { key: 'trial', label: 'In Trial' },
              { key: 'paid', label: 'Paid' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                statusFilter === tab.key
                  ? 'bg-white text-[#1A2E05] shadow-xs'
                  : 'text-[#656D5E] hover:text-[#1A2E05]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tenants Table */}
      <div className="rounded-2xl border border-[#E3E7DF] bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8F5] text-[#656D5E] uppercase tracking-wider text-[10px] font-bold border-b border-[#E3E7DF]">
              <tr>
                <th className="py-3 px-4">Cafe Name & Slug</th>
                <th className="py-3 px-4">Owner Contact</th>
                <th className="py-3 px-4">Activity & Tables</th>
                <th className="py-3 px-4">Subscription Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Trial / Expiry</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-400 text-xs">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#3F6212] mb-2" />
                    <span>Loading real-time cafe instances from database...</span>
                  </td>
                </tr>
              ) : filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400 text-xs space-y-1">
                    <Building2 className="w-8 h-8 mx-auto text-zinc-300" />
                    <p className="font-semibold text-zinc-700">No cafe tenants found</p>
                    <p className="text-[11px] text-zinc-400">Try adjusting your search query or filter tab.</p>
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F7F8F5]/40 transition-colors">
                    {/* Name & Slug */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#1A2E05] text-sm">{t.name}</div>
                      <div className="text-[11px] text-[#656D5E] font-mono">/{t.slug}</div>
                    </td>

                    {/* Owner */}
                    <td className="py-3.5 px-4 text-zinc-700">
                      <div className="font-semibold text-[#1A2E05]">{t.owner?.full_name || 'Cafe Owner'}</div>
                      <div className="text-[11px] text-[#656D5E]">{t.contact_phone || t.owner?.email || 'No phone'}</div>
                    </td>

                    {/* Activity */}
                    <td className="py-3.5 px-4 text-[#656D5E]">
                      <div className="font-bold text-[#1A2E05]">{t.total_tables || 0} Tables</div>
                      <div className="text-[11px] text-[#656D5E]">
                        {t.total_orders || 0} Orders • ₹{(t.total_revenue || 0).toLocaleString('en-IN')}
                      </div>
                    </td>

                    {/* Plan Selector */}
                    <td className="py-3.5 px-4">
                      <select
                        value={t.plan}
                        disabled={updatingId === t.id}
                        onChange={(e) => handlePlanChange(t.id, e.target.value as Tenant['plan'])}
                        className="bg-white border border-zinc-300 text-zinc-800 text-xs rounded-lg px-2 py-1 focus:ring-1 focus:ring-[#3F6212] cursor-pointer shadow-2xs font-semibold"
                      >
                        <option value="trial">Trial (Free)</option>
                        <option value="starter">Starter (₹999)</option>
                        <option value="pro">Pro (₹1,999)</option>
                        <option value="enterprise">Enterprise (₹3,999)</option>
                      </select>
                    </td>

                    {/* Active / Suspended Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          t.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${t.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {t.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>

                    {/* Trial / Expiry */}
                    <td className="py-3.5 px-4 text-[#656D5E] font-medium">
                      {t.trial_ends_at ? (
                        (() => {
                          const exp = new Date(t.trial_ends_at);
                          const isExp = exp.getTime() < Date.now();
                          return (
                            <div>
                              <div className={`font-bold text-xs ${isExp ? 'text-rose-600' : 'text-[#1A2E05]'}`}>
                                {exp.toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </div>
                              <div className="text-[11px] text-[#656D5E] font-mono flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#3F6212] shrink-0" />
                                <span>
                                  {exp.toLocaleTimeString('en-IN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  })}
                                </span>
                                {isExp && (
                                  <span className="text-[9px] bg-rose-100 text-rose-700 px-1 rounded font-bold">
                                    Expired
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="text-zinc-400 text-xs">No Expiry</div>
                      )}
                      <button
                        onClick={() => handleExtendTrial(t.id)}
                        disabled={updatingId === t.id}
                        className="text-[10px] text-[#3F6212] hover:text-[#1A2E05] font-bold underline inline-flex items-center gap-1 mt-1"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>+14 Days Extension</span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(t)}
                          disabled={updatingId === t.id}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors border shadow-2xs ${
                            t.is_active
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
                          }`}
                        >
                          {updatingId === t.id ? 'Saving...' : t.is_active ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(t)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                          title="Delete Cafe Tenant"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4 border border-[#E3E7DF]">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1A2E05]">Delete Cafe Instance?</h3>
                <p className="text-xs text-[#656D5E]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-[#656D5E] leading-relaxed">
              Are you sure you want to permanently delete <b>{deleteTarget.name}</b> (/{deleteTarget.slug})? All tables, menu items, invoices, and staff accounts for this cafe will be permanently removed.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E3E7DF]">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-2 rounded-xl border border-[#E3E7DF] text-zinc-700 font-bold text-xs hover:bg-[#F7F8F5]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteTenant}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
