'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Grid,
  Plus,
  Utensils,
  CheckCircle2,
  Users,
  Clock,
  Sparkles,
  X,
  Coffee,
  ArrowRightLeft,
  QrCode,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { TableStatus, CafeTable } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { TableQrModal } from '@/components/tables/table-qr-modal';
import { TableQrGenerator } from '@/components/tables/table-qr-generator';

export default function TablesPage() {
  const { tables, orders, addTable, updateTable, setTableStatus, settings } = useCafeStore();
  const [activeView, setActiveView] = useState<'map' | 'qr'>('map');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<CafeTable | null>(null);
  const [newTableNum, setNewTableNum] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState(4);
  const [newTableSection, setNewTableSection] = useState('Indoor AC Hall');

  // Distinct sections
  const sections = Array.from(new Set(tables.map((t) => t.section_name)));

  const filteredTables = tables.filter(
    (t) => selectedSection === 'all' || t.section_name === selectedSection
  );

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNum) return;
    addTable({
      table_number: newTableNum,
      section_name: newTableSection,
      capacity: Number(newTableCapacity),
      status: 'available',
      sort_order: tables.length + 1,
    });
    setNewTableNum('');
    setShowAddModal(false);
  };

  const statusStyles: Record<TableStatus, { bg: string; text: string; border: string }> = {
    available: { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
    occupied: { bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-300' },
    reserved: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-300' },
    cleaning: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-300' },
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Table & Seating Map</h1>
          <p className="text-xs text-zinc-500">
            Real-time visual floor plan, occupancy statuses & active table orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveView(activeView === 'qr' ? 'map' : 'qr')}
            className={
              activeView === 'qr'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'border-amber-300 text-amber-900 hover:bg-amber-50'
            }
          >
            <QrCode className="w-4 h-4 mr-1.5 text-amber-700" />
            {activeView === 'qr' ? 'View Seating Map' : 'QR Standee Generator'}
          </Button>

          <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add New Table
          </Button>
        </div>
      </div>

      {/* Main Mode Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveView('map')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            activeView === 'map'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Grid className="w-4 h-4" />
          Seating Map & Live Tables ({tables.length})
        </button>

        <button
          onClick={() => setActiveView('qr')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            activeView === 'qr'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <QrCode className="w-4 h-4" />
          Table QR Standee Generator
        </button>
      </div>

      {/* VIEW 1: DEDICATED QR CODE GENERATOR HUB */}
      {activeView === 'qr' && settings && (
        <TableQrGenerator tables={tables} settings={settings} />
      )}

      {/* VIEW 2: VISUAL SEATING & LIVE TABLE MAP */}
      {activeView === 'map' && (
        <>
          {/* Section Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedSection('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedSection === 'all'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              All Floor Sections ({tables.length})
            </button>
            {sections.map((sec) => (
              <button
                key={sec}
                onClick={() => setSelectedSection(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedSection === sec
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          {/* Visual Table Grid */}
          {tables.length === 0 ? (
            <div className="py-16 text-center border-2 border-dashed border-zinc-200 rounded-2xl bg-white space-y-3">
              <Utensils className="w-12 h-12 text-zinc-300 mx-auto" />
              <h3 className="text-base font-bold text-zinc-800">No Cafe Tables Configured</h3>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Set up your restaurant or cafe seating by clicking &quot;Add New Table&quot; above.
              </p>
              <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)} className="mt-2">
                <Plus className="w-4 h-4 mr-1.5" />
                Add First Table
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredTables.map((tbl) => {
                const style = statusStyles[tbl.status];
                const activeOrder = tbl.current_order_id
                  ? orders.find((o) => o.id === tbl.current_order_id)
                  : undefined;

                return (
                  <div
                    key={tbl.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between bg-white shadow-sm transition-all hover:shadow-md ${style.border}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono font-black text-lg text-zinc-900">
                          {tbl.table_number}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedQrTable(tbl)}
                            className="p-1 rounded-md text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
                            title="View / Print Table QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${style.bg} ${style.text} ${style.border}`}
                          >
                            {tbl.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-3">
                        <Users className="w-3.5 h-3.5" />
                        <span>{tbl.capacity} Seats ({tbl.section_name})</span>
                      </div>

                      {activeOrder ? (
                        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                          <div className="flex justify-between font-bold text-zinc-900">
                            <span>{activeOrder.order_number}</span>
                            <span>{formatCurrency(activeOrder.total_amount)}</span>
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            {activeOrder.items.length} items • Status: {activeOrder.order_status}
                          </p>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100 text-xs text-zinc-400 text-center">
                          No active bill
                        </div>
                      )}
                    </div>

                    {/* Status Action Switcher */}
                    <div className="pt-3 mt-3 border-t border-zinc-100 flex items-center justify-between gap-1">
                      <select
                        value={tbl.status}
                        onChange={(e) => setTableStatus(tbl.id, e.target.value as TableStatus)}
                        className="text-xs bg-zinc-50 border border-zinc-200 rounded px-2 py-1 text-zinc-800 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer w-full"
                      >
                        <option value="available">Mark Available</option>
                        <option value="occupied">Mark Occupied</option>
                        <option value="reserved">Mark Reserved</option>
                        <option value="cleaning">Mark Cleaning</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddTable}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Add New Cafe Table</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Table Number or Label *
                </label>
                <Input
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  placeholder="e.g. T-09, Booth 2"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Floor Section *
                </label>
                <select
                  value={newTableSection}
                  onChange={(e) => setNewTableSection(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-zinc-200 rounded-lg text-xs"
                >
                  <option value="Indoor AC Hall">Indoor AC Hall</option>
                  <option value="Courtyard Garden">Courtyard Garden</option>
                  <option value="Mezzanine Lounge">Mezzanine Lounge</option>
                  <option value="Outdoor Terrace">Outdoor Terrace</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Seating Capacity (Guests) *
                </label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={newTableCapacity}
                  onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Table
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Table QR Standee Modal */}
      {selectedQrTable && settings && (
        <TableQrModal
          table={selectedQrTable}
          settings={settings}
          isOpen={!!selectedQrTable}
          onClose={() => setSelectedQrTable(null)}
        />
      )}
    </div>
  );
}

