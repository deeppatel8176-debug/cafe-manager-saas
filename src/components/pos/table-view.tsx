'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  ShoppingBag,
  Bike,
  Package,
  Printer,
  Eye,
  ArrowRightLeft,
  X,
  Check,
  Utensils,
  Layers,
  Sparkles,
  Trash2,
  Lock,
  Crown,
  AlertTriangle,
} from 'lucide-react';
import { CafeTable, Order, TableStatus } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/lib/store/auth-store';

interface PosTableViewProps {
  tables: CafeTable[];
  orders: Order[];
  onSelectTable: (table: CafeTable, existingOrder?: Order) => void;
  onQuickBill: () => void;
  onDelivery: () => void;
  onPickUp: () => void;
  onPrintBill: (order: Order) => void;
  onAddTable: (tableData: { table_number: string; section_name: string; capacity: number }) => Promise<void>;
  onDeleteTable?: (tableId: string) => Promise<void>;
  onSeedTables: () => Promise<void>;
  onTransferOrder: (fromTableId: string, toTableId: string) => void;
  onRefresh?: () => void;
}

export function PosTableView({
  tables,
  orders,
  onSelectTable,
  onQuickBill,
  onDelivery,
  onPickUp,
  onPrintBill,
  onAddTable,
  onDeleteTable,
  onSeedTables,
  onTransferOrder,
  onRefresh,
}: PosTableViewProps) {
  // Search state
  const [billSearch, setBillSearch] = useState('');
  const [kotSearch, setKotSearch] = useState('');

  // Move KOT / Items state
  const [isMoveMode, setIsMoveMode] = useState(false);
  const [sourceTableForMove, setSourceTableForMove] = useState<CafeTable | null>(null);

  // Add Table Modal state
  const [showAddTableModal, setShowAddTableModal] = useState(false);
  const [newTableNum, setNewTableNum] = useState('');
  const [newSection, setNewSection] = useState('AC');
  const [newCapacity, setNewCapacity] = useState(4);
  const [isAddingTable, setIsAddingTable] = useState(false);
  const [addTableError, setAddTableError] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  // Plan limit & role check
  const { tenant, currentProfile } = useAuthStore();
  const isWaiter = currentProfile?.role === 'waiter';
  const isStarter = tenant?.plan === 'starter';
  const tableLimitReached = isStarter && tables.length >= 10;

  // Map of active orders by table ID
  const activeOrdersByTable = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((o) => {
      if (o.payment_status === 'unpaid' && o.order_status !== 'cancelled' && o.order_status !== 'completed') {
        if (o.table_id) {
          map.set(o.table_id, o);
        }
        if (o.table?.id) {
          map.set(o.table.id, o);
        }
      }
    });
    return map;
  }, [orders]);

  // Compute elapsed time in minutes from order creation
  const getElapsedMinutes = (createdAt?: string): string => {
    if (!createdAt) return '0 Min';
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins} Min`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  };

  // Group tables by section
  const groupedSections = useMemo(() => {
    const groups: Record<string, CafeTable[]> = {};

    // Sort tables naturally (by sort_order or numeric table_number)
    const sorted = [...tables].sort((a, b) => {
      if (a.sort_order !== b.sort_order) return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
      const strA = String(a.table_number || '');
      const strB = String(b.table_number || '');
      const numA = parseInt(strA.replace(/\D/g, ''), 10);
      const numB = parseInt(strB.replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return strA.localeCompare(strB);
    });

    sorted.forEach((t) => {
      const sec = t.section_name || 'Main Hall';
      if (!groups[sec]) groups[sec] = [];
      groups[sec].push(t);
    });

    return groups;
  }, [tables]);

  // Filter tables if searching
  const isTableMatchingSearch = (table: CafeTable): boolean => {
    if (!billSearch && !kotSearch) return true;
    const activeOrder = activeOrdersByTable.get(table.id);

    if (billSearch) {
      const q = billSearch.toLowerCase().trim();
      if (table.table_number.toLowerCase().includes(q)) return true;
      if (activeOrder && activeOrder.order_number?.toLowerCase().includes(q)) return true;
      return false;
    }

    if (kotSearch) {
      const q = kotSearch.toLowerCase().trim();
      if (table.table_number.toLowerCase().includes(q)) return true;
      if (activeOrder && activeOrder.kot_number?.toLowerCase().includes(q)) return true;
      return false;
    }

    return true;
  };

  // Handle table click
  const handleTableCardClick = (table: CafeTable) => {
    const existingOrder = activeOrdersByTable.get(table.id);

    // If Move mode is active
    if (isMoveMode) {
      if (!sourceTableForMove) {
        if (!existingOrder) {
          alert('Please select a running table that has an active order to move.');
          return;
        }
        setSourceTableForMove(table);
      } else {
        if (sourceTableForMove.id === table.id) {
          setSourceTableForMove(null);
          return;
        }
        if (existingOrder) {
          alert(`Table ${table.table_number} already has an active order! Choose an empty table to move.`);
          return;
        }
        onTransferOrder(sourceTableForMove.id, table.id);
        setSourceTableForMove(null);
        setIsMoveMode(false);
      }
      return;
    }

    // Normal mode: select table & open menu
    onSelectTable(table, existingOrder);
  };

  // Handle Add Table Form
  const handleCreateNewTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNum.trim()) return;

    if (tableLimitReached) {
      setAddTableError('Starter plan allows maximum 10 tables. Please upgrade to Pro.');
      return;
    }

    setAddTableError(null);
    setIsAddingTable(true);
    try {
      await onAddTable({
        table_number: newTableNum.trim(),
        section_name: newSection.trim() || 'AC',
        capacity: Number(newCapacity) || 4,
      });
      setNewTableNum('');
      setShowAddTableModal(false);
    } catch (err: any) {
      setAddTableError(err.message || 'Could not add table.');
    } finally {
      setIsAddingTable(false);
    }
  };

  // Handle Seed Tables
  const handleSeedClick = async () => {
    setIsSeeding(true);
    try {
      await onSeedTables();
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F6F9] overflow-y-auto select-none">
      {/* =========================================================================
          TOP ACTION BAR (Petpooja POS Style)
      ========================================================================= */}
      <div className="bg-white border-b border-[#E3E7DF] px-3 sm:px-4 py-2.5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-3">
          {/* Left: Mode Title (+ Mobile Refresh) & Search Inputs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1A2E05] tracking-tight">Table View</h2>
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  className="sm:hidden p-1.5 rounded-md border border-[#E3E7DF] bg-white hover:bg-[#F7F8F5] text-zinc-700 transition-colors"
                  title="Refresh Tables"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>

            {!isWaiter && (
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                {/* Bill No Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    placeholder="Bill No"
                    className="pl-8 pr-2 py-1.5 sm:py-1 text-xs bg-white border border-[#E3E7DF] rounded-md w-full sm:w-28 sm:focus:w-36 focus:border-[#3F6212] focus:outline-none transition-all"
                  />
                </div>

                {/* KOT No Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={kotSearch}
                    onChange={(e) => setKotSearch(e.target.value)}
                    placeholder="KOT No"
                    className="pl-8 pr-2 py-1.5 sm:py-1 text-xs bg-white border border-[#E3E7DF] rounded-md w-full sm:w-28 sm:focus:w-36 focus:border-[#3F6212] focus:outline-none transition-all"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Actions (Refresh, Add Table, Delivery, Pick Up) */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="hidden sm:inline-flex p-1.5 rounded-md border border-[#E3E7DF] bg-white hover:bg-[#F7F8F5] text-zinc-700 transition-colors shrink-0"
                title="Refresh Tables"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}

            {!isWaiter && (
              <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setShowAddTableModal(true)}
                  className="px-2 sm:px-3 py-1.5 rounded-md bg-[#3F6212] hover:bg-[#365314] text-white text-[11px] sm:text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  Add Table
                </button>

                <button
                  onClick={onDelivery}
                  className="px-2 sm:px-3 py-1.5 rounded-md bg-[#3F6212] hover:bg-[#365314] text-white text-[11px] sm:text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Bike className="w-3.5 h-3.5 shrink-0" />
                  Delivery
                </button>

                <button
                  onClick={onPickUp}
                  className="px-2 sm:px-3 py-1.5 rounded-md bg-[#3F6212] hover:bg-[#365314] text-white text-[11px] sm:text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Package className="w-3.5 h-3.5 shrink-0" />
                  Pick Up
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sub-bar: Move KOT switch & Color Legend */}
        <div className="mt-2.5 pt-2 border-t border-[#E3E7DF] flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Move KOT Toggle Pill */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsMoveMode(!isMoveMode);
                setSourceTableForMove(null);
              }}
              className={`px-3 py-1 rounded-full font-bold text-xs flex items-center gap-1.5 border transition-all ${
                isMoveMode
                  ? 'bg-[#3F6212] border-amber-600 text-white shadow-xs'
                  : 'bg-zinc-100 border-zinc-300 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Move KOT / Items
            </button>

            {isMoveMode && (
              <span className="text-[11px] font-semibold text-[#1A2E05] bg-[#ECFCCB] px-2.5 py-0.5 rounded-full border border-[#D9F99D] animate-pulse">
                {sourceTableForMove
                  ? `Selected Table ${sourceTableForMove.table_number}. Now click target table!`
                  : 'Click a running table to move.'}
              </span>
            )}
          </div>

          {/* Color Legend (Exact Match to Petpooja POS) */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#656D5E] font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#E3E8EE] border border-slate-400 inline-block" />
              <span>Blank Table</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#3B82F6] inline-block" />
              <span>Running Table</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#10B981] inline-block" />
              <span>Printed Table</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#92400E] inline-block" />
              <span>Paid Table</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B] inline-block" />
              <span className="font-semibold text-[#1A2E05]">Running KOT Table</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TABLES FLOOR PLAN (Grouped by Section)
      ========================================================================= */}
      <div className="p-4 space-y-6 flex-1">
        {tables.length === 0 ? (
          /* Empty Tables Setup Prompt */
          <div className="max-w-md mx-auto my-12 p-6 bg-white border border-[#E3E7DF] rounded-2xl shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#ECFCCB] text-[#3F6212] flex items-center justify-center mx-auto">
              <Utensils className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#1A2E05]">No Tables Configured Yet</h3>
              <p className="text-xs text-[#656D5E] mt-1">
                You can create your cafe tables individually to start taking dine-in orders.
              </p>
            </div>
            <div className="flex justify-center pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowAddTableModal(true)}
                className="text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Single Table
              </Button>
            </div>
          </div>
        ) : (
          Object.entries(groupedSections).map(([sectionName, sectionTables]) => {
            const visibleTables = sectionTables.filter(isTableMatchingSearch);
            if (visibleTables.length === 0 && (billSearch || kotSearch)) return null;

            return (
              <div key={sectionName} className="space-y-3">
                {/* Section Header */}
                <div className="flex items-center justify-between border-b border-[#E3E7DF]/80 pb-1.5">
                  <h3 className="font-bold text-sm text-zinc-800 tracking-tight">
                    {sectionName}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#656D5E]">
                    {sectionTables.length} Tables
                  </span>
                </div>

                {/* Table Cards Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 xl:grid-cols-11 gap-3">
                  {visibleTables.map((table) => {
                    const activeOrder = activeOrdersByTable.get(table.id);
                    const isRunning = Boolean(activeOrder);
                    const isSelectedForMove = sourceTableForMove?.id === table.id;

                    // If table is running KOT (Exact Yellow Petpooja Box)
                    if (isRunning && activeOrder) {
                      const elapsed = getElapsedMinutes(activeOrder.created_at);

                      return (
                        <div
                          key={table.id}
                          onClick={() => handleTableCardClick(table)}
                          className={`group relative rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between p-2 h-24 text-center shadow-xs active:scale-97 select-none ${
                            isSelectedForMove
                              ? 'bg-amber-300 border-amber-600 ring-2 ring-[#3F6212]'
                              : 'bg-[#FFF3CD] border-[#EAB308] hover:border-amber-600 text-[#1A2E05]'
                          }`}
                        >
                          {/* Top: Elapsed Time */}
                          <div className="text-[10px] font-bold text-[#3F6212] leading-none">
                            {elapsed}
                          </div>

                          {/* Center: Table Number */}
                          <div className="text-sm font-black text-[#1A2E05] leading-tight">
                            {table.table_number}
                          </div>

                          {/* Running Amount */}
                          <div className="text-[11px] font-black font-mono text-[#1A2E05] leading-none">
                            {formatCurrency(
                              Number(activeOrder.total_amount) ||
                                Number(activeOrder.subtotal) ||
                                (activeOrder.items?.reduce(
                                  (s, it) => s + (Number(it.subtotal) || (Number(it.unit_price) * Number(it.quantity)) || 0),
                                  0
                                )) ||
                                0
                            )}
                          </div>

                          {/* Bottom Action Buttons (Print & View) */}
                          <div className="flex items-center justify-center gap-1.5 pt-1 border-t border-[#D9F99D]/80 mt-0.5">
                            {!isWaiter && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPrintBill(activeOrder);
                                }}
                                title="Print / Settle Bill"
                                className="p-1 rounded bg-white hover:bg-[#ECFCCB] text-[#1A2E05] border border-[#BEF264] shadow-2xs transition-colors"
                              >
                                <Printer className="w-3 h-3" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTable(table, activeOrder);
                              }}
                              title="View & Add Items to Table"
                              className="p-1 rounded bg-white hover:bg-[#ECFCCB] text-[#1A2E05] border border-[#BEF264] shadow-2xs transition-colors"
                            >
                              <Eye className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    // If table is Blank / Available (Soft Light Gray/Blue Box with Dashed Border)
                    return (
                      <div
                        key={table.id}
                        onClick={() => handleTableCardClick(table)}
                        className={`group relative rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center p-2 h-24 shadow-2xs active:scale-97 select-none ${
                          isSelectedForMove
                            ? 'bg-[#ECFCCB] border-[#3F6212] ring-2 ring-[#4D7C0F]'
                            : 'bg-[#E9EEF4] hover:bg-[#DCE4EE] border-slate-300 text-slate-700 hover:text-slate-900 hover:border-slate-400'
                        }`}
                      >
                        {/* Delete button on hover for blank tables */}
                        {onDeleteTable && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Are you sure you want to delete Table ${table.table_number}?`)) {
                                onDeleteTable(table.id);
                              }
                            }}
                            className="absolute top-1 right-1 p-1 rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-100/80 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            title={`Delete Table ${table.table_number}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Table Number */}
                        <span className="text-base font-bold tracking-tight">
                          {table.table_number}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                          {table.capacity} seats
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          MODAL: ADD NEW TABLE
      ========================================================================= */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
          <form
            onSubmit={handleCreateNewTable}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <h3 className="font-bold text-sm text-[#1A2E05]">Add New Cafe Table</h3>
              <button
                type="button"
                onClick={() => setShowAddTableModal(false)}
                className="text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {addTableError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{addTableError}</p>
                    {tableLimitReached && (
                      <a
                        href="/subscription"
                        className="inline-flex items-center gap-1 text-[11px] text-[#3F6212] font-bold underline mt-1"
                      >
                        <Crown className="w-3 h-3" /> Upgrade to Pro Plan →
                      </a>
                    )}
                  </div>
                </div>
              )}

              {tableLimitReached && !addTableError && (
                <div className="p-2.5 bg-[#F7F8F5] border border-[#E3E7DF] rounded-lg text-[#1A2E05] text-xs flex items-start gap-2">
                  <Lock className="w-4 h-4 text-[#3F6212] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Starter Plan Table Limit Reached (10/10)</p>
                    <p className="text-[11px] text-[#3F6212] mt-0.5">
                      Starter plan is limited to 10 tables maximum.
                    </p>
                    <a
                      href="/subscription"
                      className="inline-flex items-center gap-1 text-[11px] text-[#3F6212] font-bold underline mt-1"
                    >
                      <Crown className="w-3 h-3" /> Upgrade to Pro for Unlimited Tables →
                    </a>
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Table Number / Name *
                </label>
                <Input
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  placeholder="e.g. 15 or T-15"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Section</label>
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {['AC', 'Garden', 'Rooftop'].map((sec) => (
                    <button
                      type="button"
                      key={sec}
                      onClick={() => setNewSection(sec)}
                      className={`py-1 rounded-md text-xs font-bold border transition-colors ${
                        newSection === sec
                          ? 'bg-[#3F6212] text-white border-amber-600'
                          : 'bg-[#F7F8F5] border-[#E3E7DF] text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
                <Input
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  placeholder="Or custom section name..."
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Seating Capacity</label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-[#E3E7DF]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAddTableModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isAddingTable || tableLimitReached}
                className="disabled:opacity-50"
              >
                {tableLimitReached ? 'Limit Reached' : isAddingTable ? 'Saving...' : 'Create Table'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

