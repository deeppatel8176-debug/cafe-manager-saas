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
  Trash2,
  Edit2,
  AlertTriangle,
  Lock,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { TableStatus, CafeTable } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { TableQrModal } from '@/components/tables/table-qr-modal';
import { TableQrGenerator } from '@/components/tables/table-qr-generator';

export default function TablesPage() {
  const { tables, orders, addTable, updateTable, setTableStatus, deleteTable, settings } = useCafeStore();
  const { tenant } = useAuthStore();
  const [activeView, setActiveView] = useState<'map' | 'qr'>('map');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<CafeTable | null>(null);

  // Plan limit check
  const isStarter = tenant?.plan === 'starter';
  const tableLimitReached = isStarter && tables.length >= 10;
  const [addError, setAddError] = useState<string | null>(null);

  // Add Table state
  const [newTableNum, setNewTableNum] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState(4);
  const [newTableSection, setNewTableSection] = useState('Indoor AC Hall');

  // Delete Table Modal state
  const [tableToDelete, setTableToDelete] = useState<CafeTable | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit Table Modal state
  const [tableToEdit, setTableToEdit] = useState<CafeTable | null>(null);
  const [editTableNum, setEditTableNum] = useState('');
  const [editTableCapacity, setEditTableCapacity] = useState(4);
  const [editTableSection, setEditTableSection] = useState('Indoor AC Hall');

  // Distinct sections
  const sections = Array.from(new Set(tables.map((t) => t.section_name)));

  const filteredTables = tables.filter(
    (t) => selectedSection === 'all' || t.section_name === selectedSection
  );

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNum.trim()) return;

    if (tableLimitReached) {
      setAddError('Starter plan is limited to 10 tables maximum. Please upgrade to Pro.');
      return;
    }

    setAddError(null);
    try {
      await addTable({
        table_number: newTableNum.trim(),
        section_name: newTableSection.trim(),
        capacity: Number(newTableCapacity),
        status: 'available',
        sort_order: tables.length + 1,
      });
      setNewTableNum('');
      setShowAddModal(false);
    } catch (err: any) {
      setAddError(err.message || 'Could not add table.');
    }
  };

  const handleOpenEdit = (table: CafeTable) => {
    setTableToEdit(table);
    setEditTableNum(table.table_number);
    setEditTableCapacity(table.capacity);
    setEditTableSection(table.section_name);
  };

  const handleSaveEditTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableToEdit || !editTableNum.trim()) return;

    updateTable(tableToEdit.id, {
      table_number: editTableNum.trim(),
      capacity: Number(editTableCapacity),
      section_name: editTableSection.trim(),
    });

    setTableToEdit(null);
  };

  const handleConfirmDelete = async () => {
    if (!tableToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTable(tableToDelete.id);
    } finally {
      setIsDeleting(false);
      setTableToDelete(null);
    }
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

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setAddError(null);
              setShowAddModal(true);
            }}
            className="bg-amber-600 hover:bg-amber-700"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add New Table
          </Button>
        </div>
      </div>

      {/* Starter Plan Table Limit Banner */}
      {isStarter && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
          tableLimitReached
            ? 'bg-amber-50 border-amber-300 text-amber-900'
            : 'bg-zinc-50 border-zinc-200 text-zinc-700'
        }`}>
          <div className="flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full ${tableLimitReached ? 'bg-amber-600 animate-pulse' : 'bg-emerald-500'}`} />
            <div>
              <span className="font-bold">Starter Plan Table Limit: </span>
              <span>{tables.length} / 10 Tables Created</span>
              {tableLimitReached && (
                <span className="ml-2 font-semibold text-amber-800">
                  (Maximum 10 tables limit reached!)
                </span>
              )}
            </div>
          </div>
          {tableLimitReached && (
            <a
              href="/#pricing"
              className="inline-flex items-center gap-1.5 bg-[#7A242B] hover:bg-[#621d23] text-white px-3 py-1.5 rounded-lg font-bold text-[11px] shadow-xs transition-colors shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              Upgrade to Pro for Unlimited
            </a>
          )}
        </div>
      )}

      {/* Main Mode Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveView('map')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            activeView === 'map'
              ? 'bg-amber-600 text-white shadow-xs'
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
              ? 'bg-amber-600 text-white shadow-xs'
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
                  ? 'bg-amber-600 text-white shadow-xs'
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
                    ? 'bg-amber-600 text-white shadow-xs'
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
              <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)} className="mt-2 bg-amber-600 hover:bg-amber-700">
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
                    className={`rounded-2xl border p-4 flex flex-col justify-between bg-white shadow-xs transition-all hover:shadow-md ${style.border}`}
                  >
                    <div>
                      {/* Table Header: Number, QR, Edit, Delete, Status */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono font-black text-lg text-zinc-900">
                          {tbl.table_number}
                        </span>
                        <div className="flex items-center gap-1">
                          {/* QR Code */}
                          <button
                            onClick={() => setSelectedQrTable(tbl)}
                            className="p-1 rounded-md text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
                            title="View / Print Table QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Table */}
                          <button
                            onClick={() => handleOpenEdit(tbl)}
                            className="p-1 rounded-md text-zinc-500 hover:text-amber-800 hover:bg-amber-50 border border-zinc-200 hover:border-amber-200 transition-colors"
                            title={`Edit Table ${tbl.table_number}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Table */}
                          <button
                            onClick={() => setTableToDelete(tbl)}
                            className="p-1 rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-50 border border-zinc-200 hover:border-rose-200 transition-colors"
                            title={`Delete Table ${tbl.table_number}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

                    {/* Status Action Switcher & Delete Button */}
                    <div className="pt-3 mt-3 border-t border-zinc-100 flex items-center justify-between gap-1.5">
                      <select
                        value={tbl.status}
                        onChange={(e) => setTableStatus(tbl.id, e.target.value as TableStatus)}
                        className="text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1.5 text-zinc-800 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer flex-1"
                      >
                        <option value="available">Mark Available</option>
                        <option value="occupied">Mark Occupied</option>
                        <option value="reserved">Mark Reserved</option>
                        <option value="cleaning">Mark Cleaning</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setTableToDelete(tbl)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 border border-zinc-200 hover:border-rose-200 transition-colors shrink-0"
                        title={`Delete Table ${tbl.table_number}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {tableToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 space-y-4 border border-zinc-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-900">
                  Delete Table {tableToDelete.table_number}?
                </h3>
                <p className="text-xs text-zinc-500">
                  Section: {tableToDelete.section_name} • {tableToDelete.capacity} Seats
                </p>
              </div>
            </div>

            {/* Check if table has active order */}
            {tableToDelete.current_order_id && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                <p className="font-bold flex items-center gap-1 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Warning: Active Order Attached</span>
                </p>
                <p className="text-[11px] text-amber-700">
                  This table currently has an active running bill. If you delete this table, the bill will remain in Live Orders but will be detached from this table.
                </p>
              </div>
            )}

            <p className="text-xs text-zinc-600">
              Are you sure you want to permanently delete table <strong>{tableToDelete.table_number}</strong>? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTableToDelete(null)}
                className="text-xs"
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Table'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Table Modal */}
      {tableToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <form
            onSubmit={handleSaveEditTable}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 border border-zinc-200"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Edit Table {tableToEdit.table_number}</h3>
              <button
                type="button"
                onClick={() => setTableToEdit(null)}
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
                  value={editTableNum}
                  onChange={(e) => setEditTableNum(e.target.value)}
                  placeholder="e.g. T-01, 1, Booth 2"
                  required
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Floor Section *
                </label>
                <Input
                  value={editTableSection}
                  onChange={(e) => setEditTableSection(e.target.value)}
                  placeholder="e.g. Indoor AC Hall, Garden, AC"
                  required
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Seating Capacity (Guests) *
                </label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={editTableCapacity}
                  onChange={(e) => setEditTableCapacity(Number(e.target.value))}
                  required
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTableToEdit(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs"
              >
                Save Changes
              </Button>
            </div>
          </form>
        </div>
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
              {addError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{addError}</p>
                    {tableLimitReached && (
                      <a
                        href="/#pricing"
                        className="inline-flex items-center gap-1 text-[11px] text-[#7A242B] font-bold underline mt-1"
                      >
                        <Crown className="w-3 h-3" /> Upgrade to Pro Plan →
                      </a>
                    )}
                  </div>
                </div>
              )}

              {tableLimitReached && !addError && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Starter Plan Limit Reached</p>
                    <p className="text-[11px] text-amber-700 mt-0.5">
                      You have reached the maximum limit of 10 tables on the Starter plan.
                    </p>
                    <a
                      href="/#pricing"
                      className="inline-flex items-center gap-1 text-[11px] text-[#7A242B] font-bold underline mt-1"
                    >
                      <Crown className="w-3 h-3" /> Upgrade to Pro for Unlimited Tables →
                    </a>
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Table Number or Label *
                </label>
                <Input
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  placeholder="e.g. T-09, Booth 2"
                  required
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Floor Section *
                </label>
                <Input
                  value={newTableSection}
                  onChange={(e) => setNewTableSection(e.target.value)}
                  placeholder="e.g. Indoor AC Hall, AC, Garden"
                  required
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Seating Capacity (Guests) *
                </label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={newTableCapacity}
                  onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                  required
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddModal(false)} className="text-xs">
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={tableLimitReached}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {tableLimitReached ? 'Limit Reached' : 'Save Table'}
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
