'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Coffee, ArrowRight, Utensils, CheckCircle } from 'lucide-react';
import { CafeTable, CafeSettings } from '@/types';
import { Button } from '@/components/ui/button';

export default function TableSelectionRedirectPage() {
  const router = useRouter();
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [settings, setSettings] = useState<CafeSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [customTable, setCustomTable] = useState('');
  const [tenantParam, setTenantParam] = useState('');

  useEffect(() => {
    async function fetchTables() {
      try {
        const urlTenant =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('tenant') || ''
            : '';
        if (urlTenant) setTenantParam(urlTenant);
        const qs = urlTenant ? `?tenant_id=${encodeURIComponent(urlTenant)}` : '';

        const [tblRes, setRes] = await Promise.all([
          fetch(`/api/tables${qs}`).then((r) => r.json()).catch(() => ({ tables: [] })),
          fetch(`/api/settings${qs}`).then((r) => r.json()).catch(() => ({ settings: null })),
        ]);
        setTables(tblRes.tables || []);
        if (setRes.settings) setSettings(setRes.settings);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchTables();
  }, []);

  const handleSelectTable = (tblNum: string) => {
    const qs = tenantParam ? `?tenant=${encodeURIComponent(tenantParam)}` : '';
    router.push(`/t/${encodeURIComponent(tblNum)}${qs}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3 animate-pulse">
            <Coffee className="w-6 h-6 text-amber-600" />
          </div>
          <p className="text-xs text-zinc-600 font-semibold">Loading Cafe Tables...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col max-w-md mx-auto p-4 select-none">
      <div className="text-center py-6">
        <div className="h-16 w-16 rounded-full bg-[#f6ecd9] border border-amber-300 mx-auto flex items-center justify-center overflow-hidden mb-3 shadow-sm">
          <img src={settings?.logo_url || '/logo.png'} alt="Logo" className="h-full w-full object-cover" />
        </div>
        <h1 className="text-xl font-black text-zinc-900 tracking-tight">
          Welcome to {settings?.cafe_name || 'Pie Cafe'}
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Select your table or enter table number to browse the digital menu
        </p>
      </div>

      {/* Manual Input */}
      <div className="bg-white rounded-2xl p-4 border border-amber-200/80 shadow-xs mb-4">
        <label className="text-xs font-bold text-zinc-700 block mb-1.5">
          Enter Table Number
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customTable}
            onChange={(e) => setCustomTable(e.target.value)}
            placeholder="e.g. T-01, 2, 5"
            className="flex-1 text-xs p-2.5 rounded-xl border border-zinc-200 uppercase font-mono font-bold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
          />
          <Button
            variant="primary"
            size="sm"
            disabled={!customTable.trim()}
            onClick={() => handleSelectTable(customTable.trim())}
            className="px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl"
          >
            Go <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>

      {/* Quick Tables Grid */}
      <div className="bg-white rounded-2xl p-4 border border-amber-200/80 shadow-xs flex-1">
        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
          Available Tables
        </h3>

        {tables.length === 0 ? (
          <div className="text-center py-8">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSelectTable('T-01')}
              className="text-xs border-amber-300 text-amber-900"
            >
              Open Menu on Table T-01
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {tables.map((t) => (
              <button
                key={t.id}
                onClick={() => handleSelectTable(t.table_number)}
                className="p-3 rounded-xl border border-zinc-200 hover:border-amber-500 bg-zinc-50/50 hover:bg-amber-50/60 transition-all text-left flex items-center justify-between group active:scale-98"
              >
                <div>
                  <span className="text-sm font-black text-zinc-900 block font-mono">
                    {t.table_number}
                  </span>
                  <span className="text-[10px] text-zinc-500 block truncate">
                    {t.section_name} • {t.capacity} seats
                  </span>
                </div>
                <div className="w-6 h-6 rounded-full bg-white border border-zinc-200 group-hover:border-amber-400 group-hover:bg-amber-500 group-hover:text-white flex items-center justify-center transition-colors">
                  <ArrowRight className="w-3 h-3 text-zinc-400 group-hover:text-white" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

