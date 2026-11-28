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
} from 'lucide-react';
import { Tenant } from '@/types/saas';
import { getPlatformOverview, toggleTenantStatus, updateTenantPlan } from '../actions';

export default function TenantsAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchTenants = async () => {
    setLoading(true);
    const data = await getPlatformOverview();
    setTenants(data.tenants);
    setLoading(false);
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

  const filteredTenants = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase()) ||
      (t.owner?.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.contact_phone || '').includes(search)
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Tenant Management</h1>
          <p className="text-sm text-slate-400">Control active cafe databases, plans, and suspension</p>
        </div>

        <button
          onClick={fetchTenants}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by cafe name, slug, email, or phone..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
        />
      </div>

      {/* Tenants Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Cafe Name & Slug</th>
                <th className="py-3 px-4">Owner Contact</th>
                <th className="py-3 px-4">Subscription Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Trial / Expiry</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    No cafe tenants found matching your filter.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-900/40 transition-colors">
                    {/* Name & Slug */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{t.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">/{t.slug}</div>
                    </td>

                    {/* Owner */}
                    <td className="py-3.5 px-4 text-slate-300">
                      <div>{t.owner?.full_name || 'Cafe Owner'}</div>
                      <div className="text-[11px] text-slate-400">{t.contact_phone || t.owner?.email}</div>
                    </td>

                    {/* Plan Selector */}
                    <td className="py-3.5 px-4">
                      <select
                        value={t.plan}
                        disabled={updatingId === t.id}
                        onChange={(e) => handlePlanChange(t.id, e.target.value as Tenant['plan'])}
                        className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded px-2 py-1 focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                      >
                        <option value="trial">Trial (Free)</option>
                        <option value="starter">Starter (₹999)</option>
                        <option value="pro">Pro (₹2,499)</option>
                        <option value="enterprise">Enterprise (₹7,999)</option>
                      </select>
                    </td>

                    {/* Active / Suspended Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          t.is_active
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                            : 'bg-rose-950 text-rose-400 border border-rose-800/50'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${t.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {t.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>

                    {/* Trial / Expiry */}
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(t.trial_ends_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleToggleStatus(t)}
                        disabled={updatingId === t.id}
                        className={`px-3 py-1 rounded text-xs font-semibold transition-colors border ${
                          t.is_active
                            ? 'bg-rose-950/40 text-rose-400 hover:bg-rose-900/60 border-rose-800/50'
                            : 'bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/60 border-emerald-800/50'
                        }`}
                      >
                        {updatingId === t.id ? 'Saving...' : t.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
