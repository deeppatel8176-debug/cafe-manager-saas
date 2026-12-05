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
      <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full bg-[#ECFCCB] flex items-center justify-center mx-auto mb-3 animate-pulse">
            <Coffee className="w-6 h-6 text-[#3F6212]" />
          </div>
          <p className="text-xs text-[#656D5E] font-semibold">Loading Cafe Tables...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col max-w-md mx-auto p-4 select-none">
      <div className="text-center py-6">
        <div className="h-16 w-16 rounded-full bg-[#F1F4EC] border border-[#D9F99D] mx-auto flex items-center justify-center overflow-hidden mb-3 shadow-sm">
          <img src={settings?.logo_url || '/logo.png'} alt="Logo" className="h-full w-full object-cover" />
        </div>
        <h1 className="text-xl font-black text-[#1A2E05] tracking-tight">
          Welcome to {settings?.cafe_name || 'Pie Cafe'}
        </h1>
        <p className="text-xs text-[#656D5E] mt-1">
          Select your table or enter table number to browse the digital menu
        </p>
      </div>

      {/* Manual Input */}
      <div className="bg-white rounded-2xl p-4 border border-[#E3E7DF] shadow-xs mb-4">
        <label className="text-xs font-bold text-zinc-700 block mb-1.5">
          Enter Table Number
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customTable}
            onChange={(e) => setCustomTable(e.target.value)}
            placeholder="e.g. T-01, 2, 5"
            className="flex-1 text-xs p-2.5 rounded-xl border border-[#E3E7DF] uppercase font-mono font-bold focus:ring-2 focus:ring-[#3F6212]/20 focus:border-[#3F6212] outline-none"
          />
          <Button
            variant="primary"
            size="sm"
            disabled={!customTable.trim()}
            onClick={() => handleSelectTable(customTable.trim())}
            className="px-4 bg-[#3F6212] hover:bg-[#365314] text-white font-bold text-xs rounded-xl"
          >
            Go <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>

      {/* Quick Tables Grid */}
      <div className="bg-white rounded-2xl p-4 border border-[#E3E7DF] shadow-xs flex-1">
        <h3 className="text-xs font-bold text-[#656D5E] uppercase tracking-wider mb-3">
          Available Tables
        </h3>

        {tables.length === 0 ? (
          <div className="text-center py-8">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSelectTable('T-01')}
              className="text-xs border-[#D9F99D] text-[#1A2E05]"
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
                className="p-3 rounded-xl border border-[#E3E7DF] hover:border-[#3F6212] bg-[#F7F8F5]/50 hover:bg-[#F7F8F5] transition-all text-left flex items-center justify-between group active:scale-98"
              >
                <div>
                  <span className="text-sm font-black text-[#1A2E05] block font-mono">
                    {t.table_number}
                  </span>
                  <span className="text-[10px] text-[#656D5E] block truncate">
                    {t.section_name} • {t.capacity} seats
                  </span>
                </div>
                <div className="w-6 h-6 rounded-full bg-white border border-[#E3E7DF] group-hover:border-[#BEF264] group-hover:bg-[#F7F8F5]0 group-hover:text-white flex items-center justify-center transition-colors">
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

