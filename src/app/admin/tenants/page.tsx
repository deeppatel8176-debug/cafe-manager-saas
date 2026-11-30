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
          <h1 className="text-2xl font-black tracking-tight text-zinc-950">Tenant Management</h1>
          <p className="text-xs text-zinc-600 mt-0.5">Control active cafe databases, plans, and suspension</p>
        </div>

        <button
          onClick={fetchTenants}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-800 text-xs font-bold transition-colors disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by cafe name, slug, email, or phone..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-600 placeholder-zinc-400 shadow-2xs"
        />
      </div>

      {/* Tenants Table */}
      <div className="rounded-2xl border border-amber-200/80 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-600 uppercase tracking-wider text-[10px] font-bold border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4">Cafe Name & Slug</th>
                <th className="py-3 px-4">Owner Contact</th>
                <th className="py-3 px-4">Subscription Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Trial / Expiry</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-400 text-xs">
                    No cafe tenants found matching your filter.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-amber-50/40 transition-colors">
                    {/* Name & Slug */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-zinc-950">{t.name}</div>
                      <div className="text-[11px] text-zinc-500 font-mono">/{t.slug}</div>
                    </td>

                    {/* Owner */}
                    <td className="py-3.5 px-4 text-zinc-700">
                      <div className="font-semibold text-zinc-900">{t.owner?.full_name || 'Cafe Owner'}</div>
                      <div className="text-[11px] text-zinc-500">{t.contact_phone || t.owner?.email}</div>
                    </td>

                    {/* Plan Selector */}
                    <td className="py-3.5 px-4">
                      <select
                        value={t.plan}
                        disabled={updatingId === t.id}
                        onChange={(e) => handlePlanChange(t.id, e.target.value as Tenant['plan'])}
                        className="bg-white border border-zinc-300 text-zinc-800 text-xs rounded-lg px-2 py-1 focus:ring-1 focus:ring-amber-500 cursor-pointer shadow-2xs font-medium"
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
                    <td className="py-3.5 px-4 text-zinc-500 font-medium">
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
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors border shadow-2xs ${
                          t.is_active
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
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
