'use client';

import React, { useState, useMemo } from 'react';
import {
  Coffee,
  LayoutDashboard,
  UtensilsCrossed,
  ChefHat,
  Grid,
  BookOpen,
  Receipt,
  Users,
  BarChart3,
  Search,
  RefreshCw,
  Plus,
  Bike,
  Package,
  ArrowRightLeft,
  Printer,
  Eye,
  ShoppingBag,
  Clock,
  CheckCircle2,
  X,
  Minus,
} from 'lucide-react';

interface DemoItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface DemoOrderItem {
  item: DemoItem;
  qty: number;
}

interface DemoTable {
  id: string;
  number: string;
  seats: number;
  status: 'blank' | 'kot' | 'settled';
  billNo?: string;
  kotNo?: string;
  items: DemoOrderItem[];
}

const DEMO_MENU: DemoItem[] = [
  { id: 'm1', name: 'Cafe Latte', price: 180, category: 'Coffee' },
  { id: 'm2', name: 'Hazelnut Cold Coffee', price: 210, category: 'Cold Brew' },
  { id: 'm3', name: 'Butter Croissant', price: 140, category: 'Bakery' },
  { id: 'm4', name: 'Grilled Cheese Sandwich', price: 190, category: 'Kitchen' },
  { id: 'm5', name: 'Iced Matcha Latte', price: 220, category: 'Specialty' },
  { id: 'm6', name: 'Espresso Cappuccino', price: 160, category: 'Coffee' },
];

const INITIAL_TABLES: DemoTable[] = [
  {
    id: 't1',
    number: 'T1',
    seats: 4,
    status: 'kot',
    billNo: 'INV-167110',
    kotNo: 'KOT-101',
    items: [{ item: DEMO_MENU[0], qty: 1 }],
  },
  { id: 't2', number: 'T2', seats: 4, status: 'blank', items: [] },
  { id: 't3', number: 'T3', seats: 4, status: 'blank', items: [] },
  { id: 't4', number: 'T4', seats: 4, status: 'blank', items: [] },
  { id: 't5', number: 'T5', seats: 6, status: 'blank', items: [] },
  { id: 't6', number: 'T6', seats: 6, status: 'blank', items: [] },
];

function calcTotal(items: DemoOrderItem[]) {
  const sub = items.reduce((s, it) => s + it.item.price * it.qty, 0);
  return Math.round(sub * 1.05 * 100) / 100; // 5% GST
}

export function HeroPosPreview() {
  const [tables, setTables] = useState<DemoTable[]>(INITIAL_TABLES);
  const [billSearch, setBillSearch] = useState('');
  const [kotSearch, setKotSearch] = useState('');
  const [moveMode, setMoveMode] = useState(false);
  const [moveSourceId, setMoveSourceId] = useState<string | null>(null);
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [draftItems, setDraftItems] = useState<DemoOrderItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2500);
  };

  const activeTables = useMemo(() => tables.filter((t) => t.status === 'kot'), [tables]);
  const totalPending = useMemo(
    () => activeTables.reduce((s, t) => s + calcTotal(t.items), 0),
    [activeTables]
  );

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      if (billSearch.trim()) {
        const q = billSearch.toLowerCase();
        if (!t.number.toLowerCase().includes(q) && !(t.billNo || '').toLowerCase().includes(q)) {
          return false;
        }
      }
      if (kotSearch.trim()) {
        const q = kotSearch.toLowerCase();
        if (!(t.kotNo || '').toLowerCase().includes(q) && !t.number.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [tables, billSearch, kotSearch]);

  const openTableMenu = (table: DemoTable) => {
    if (moveMode) {
      if (!moveSourceId) {
        if (table.status !== 'kot') {
          showToast('Select a running table first to move KOT.');
          return;
        }
        setMoveSourceId(table.id);
        showToast(`Selected ${table.number}. Now click a blank table.`);
        return;
      }
      if (moveSourceId === table.id) {
        setMoveSourceId(null);
        return;
      }
      const src = tables.find((t) => t.id === moveSourceId);
      if (!src) return;
      setTables((prev) =>
        prev.map((t) => {
          if (t.id === src.id) return { ...t, status: 'blank', billNo: undefined, kotNo: undefined, items: [] };
          if (t.id === table.id)
            return { ...t, status: 'kot', billNo: src.billNo, kotNo: src.kotNo, items: src.items };
          return t;
        })
      );
      showToast(`Moved KOT from ${src.number} → ${table.number}`);
      setMoveSourceId(null);
      setMoveMode(false);
      return;
    }

    setEditingTableId(table.id);
    setDraftItems(table.items.map((x) => ({ ...x })));
  };

  const addDraftItem = (item: DemoItem) => {
    setDraftItems((prev) => {
      const idx = prev.findIndex((p) => p.item.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const decDraftItem = (itemId: string) => {
    setDraftItems((prev) =>
      prev
        .map((p) => (p.item.id === itemId ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  const handleSendKot = () => {
    if (!editingTableId || draftItems.length === 0) return;
    const target = tables.find((t) => t.id === editingTableId);
    const randNum = Math.floor(167111 + Math.random() * 800);
    setTables((prev) =>
      prev.map((t) =>
        t.id === editingTableId
          ? {
              ...t,
              status: 'kot',
              billNo: t.billNo || `INV-${randNum}`,
              kotNo: t.kotNo || `KOT-${Math.floor(102 + Math.random() * 90)}`,
              items: draftItems,
            }
          : t
      )
    );
    showToast(`KOT sent to Kitchen for ${target?.number}`);
    setEditingTableId(null);
  };

  const handleSettleTable = (tableId: string) => {
    const t = tables.find((x) => x.id === tableId);
    if (!t) return;
    const amt = calcTotal(t.items);
    setTables((prev) =>
      prev.map((x) =>
        x.id === tableId ? { ...x, status: 'blank', billNo: undefined, kotNo: undefined, items: [] } : x
      )
    );
    showToast(`Settled ${t.number} (₹${amt.toFixed(2)}) — Table cleared!`);
  };

  const handleAddTable = () => {
    const nextIdx = tables.length + 1;
    setTables((prev) => [
      ...prev,
      { id: `t${nextIdx}`, number: `T${nextIdx}`, seats: 4, status: 'blank', items: [] },
    ]);
    showToast(`Added Table T${nextIdx}`);
  };

  const editingTable = tables.find((t) => t.id === editingTableId) || null;

  return (
    <div className="bg-[#F7F8F5] text-[#1A2E05] text-left relative select-none">
      {/* Live Toast inside Interactive Preview */}
      {toastMsg && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-[#1A2E05] text-white text-[11px] font-medium px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 animate-in fade-in">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#BEF264]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row min-h-[430px]">
        {/* Left Sidebar */}
        <aside className="hidden md:flex w-48 bg-white border-r border-[#E3E7DF] flex-col justify-between p-2.5 shrink-0">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 pb-2 border-b border-[#E3E7DF]">
              <div className="w-7 h-7 rounded-full bg-[#F1F4EC] border border-[#E3E7DF] flex items-center justify-center shrink-0">
                <Coffee className="w-3.5 h-3.5 text-[#3F6212]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold truncate">Pie Cafe (Demo)</div>
                <div className="text-[9px] text-[#656D5E] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#65A30D]" />
                  GST: Verified
                </div>
              </div>
            </div>

            <div className="bg-[#F7F8F5] border border-[#E3E7DF] rounded-lg p-2">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[9px] font-semibold text-[#656D5E] uppercase">Current Session</span>
                <span className="text-[9px] px-1 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200 font-medium">
                  Admin
                </span>
              </div>
              <div className="text-[11px] font-semibold">Demo Manager</div>
            </div>

            <nav className="space-y-0.5 text-[11px]">
              <div className="flex items-center justify-between px-2 py-1.5 rounded-md bg-[#3F6212] text-white font-medium">
                <span className="flex items-center gap-2">
                  <Coffee className="w-3.5 h-3.5" />
                  POS Terminal
                </span>
                <kbd className="text-[8px] px-1 rounded bg-[#365314] border border-[#65A30D] text-[#ECFCCB]">F2</kbd>
              </div>
              {[
                { icon: LayoutDashboard, label: 'Dashboard' },
                { icon: UtensilsCrossed, label: 'Live Orders', badge: activeTables.length || undefined },
                { icon: ChefHat, label: 'Kitchen (KDS)', badge: activeTables.length ? `${activeTables.length} KOT` : undefined },
                { icon: Grid, label: 'Table Management' },
                { icon: BookOpen, label: 'Menu Catalog' },
                { icon: Receipt, label: 'Daily Expenses' },
                { icon: Users, label: 'Customers (CRM)' },
                { icon: BarChart3, label: 'Reports & GST' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-2 py-1 rounded-md text-[#656D5E]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-[9px] px-1.5 rounded-full bg-[#3F6212] text-white font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="pt-2 border-t border-[#E3E7DF] text-[10px] text-[#656D5E] flex items-center justify-between">
            <span className="flex items-center gap-1 text-[#3F6212] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#65A30D]" /> Online
            </span>
            <span>Interactive Demo</span>
          </div>
        </aside>

        {/* Main POS Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <div className="h-11 bg-white border-b border-[#E3E7DF] px-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openTableMenu(tables[0])}
              className="px-2.5 py-1 rounded-md bg-[#3F6212] hover:bg-[#365314] text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Quick POS (F2)</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 bg-[#F7F8F5] border border-[#E3E7DF] rounded text-[10px] font-mono text-[#1A2E05]">
                <Clock className="w-3 h-3 text-[#3F6212]" />
                <span>Live</span>
              </div>
              <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 bg-[#F7F8F5] border border-[#E3E7DF] rounded text-[10px] text-[#4D5547]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#65A30D]" />
                <span>GSTIN: 27AABCT3518Q1ZV</span>
              </div>
            </div>
          </div>

          {/* Split Body: Table View + Bill Settlement Dock */}
          <div className="flex-1 flex flex-col md:flex-row min-h-0">
            {/* Center Table View */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Toolbar */}
              <div className="bg-white border-b border-[#E3E7DF] px-3 py-2 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#1A2E05]">Table View</span>
                    <div className="relative">
                      <Search className="w-3 h-3 absolute left-2 top-1.5 text-zinc-400" />
                      <input
                        type="text"
                        value={billSearch}
                        onChange={(e) => setBillSearch(e.target.value)}
                        placeholder="Bill No"
                        className="pl-6 pr-2 py-0.5 text-[11px] bg-white border border-[#E3E7DF] rounded w-20 focus:outline-none focus:border-[#3F6212]"
                      />
                    </div>
                    <div className="relative">
                      <Search className="w-3 h-3 absolute left-2 top-1.5 text-zinc-400" />
                      <input
                        type="text"
                        value={kotSearch}
                        onChange={(e) => setKotSearch(e.target.value)}
                        placeholder="KOT No"
                        className="pl-6 pr-2 py-0.5 text-[11px] bg-white border border-[#E3E7DF] rounded w-20 focus:outline-none focus:border-[#3F6212]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTables(INITIAL_TABLES);
                        setBillSearch('');
                        setKotSearch('');
                        showToast('Demo tables reset');
                      }}
                      className="p-1 rounded border border-[#E3E7DF] bg-white hover:bg-[#F7F8F5] text-[#656D5E]"
                      title="Reset Demo Tables"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleAddTable}
                      className="px-2 py-1 rounded bg-[#3F6212] hover:bg-[#365314] text-white text-[10px] font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Table
                    </button>
                    <button
                      type="button"
                      onClick={() => openTableMenu(tables[0])}
                      className="hidden sm:flex px-2 py-1 rounded bg-[#3F6212] hover:bg-[#365314] text-white text-[10px] font-semibold items-center gap-1"
                    >
                      <Bike className="w-3 h-3" />
                      Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => openTableMenu(tables[0])}
                      className="hidden sm:flex px-2 py-1 rounded bg-[#3F6212] hover:bg-[#365314] text-white text-[10px] font-semibold items-center gap-1"
                    >
                      <Package className="w-3 h-3" />
                      Pick Up
                    </button>
                  </div>
                </div>

                {/* Move KOT & Legend */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#E3E7DF] text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      setMoveMode(!moveMode);
                      setMoveSourceId(null);
                    }}
                    className={`px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 border transition-colors ${
                      moveMode
                        ? 'bg-[#3F6212] text-white border-[#3F6212]'
                        : 'bg-[#F7F8F5] text-[#1A2E05] border-[#E3E7DF] hover:bg-[#ECFCCB]'
                    }`}
                  >
                    <ArrowRightLeft className="w-2.5 h-2.5" />
                    {moveMode ? 'Select Table to Move' : 'Move KOT / Items'}
                  </button>

                  <div className="flex items-center gap-2.5 text-[10px] text-[#656D5E]">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-zinc-300" /> Blank
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-500" /> Running KOT
                    </span>
                  </div>
                </div>
              </div>

              {/* Floor Plan OR Inline Menu Picker */}
              <div className="flex-1 p-3 overflow-y-auto">
                {editingTable ? (
                  <div className="bg-white border border-[#E3E7DF] rounded-xl p-3 space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
                      <div>
                        <h4 className="text-xs font-bold text-[#1A2E05]">
                          Table {editingTable.number} — Add Items &amp; Send KOT
                        </h4>
                        <p className="text-[10px] text-[#656D5E]">Click menu items below to add to table order</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingTableId(null)}
                        className="p-1 rounded hover:bg-[#F7F8F5] text-[#656D5E]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {DEMO_MENU.map((item) => {
                        const inCart = draftItems.find((d) => d.item.id === item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => addDraftItem(item)}
                            className={`p-2 rounded-lg border text-left transition-all ${
                              inCart
                                ? 'bg-[#ECFCCB]/60 border-[#3F6212]'
                                : 'bg-[#F7F8F5] border-[#E3E7DF] hover:border-[#BEF264]'
                            }`}
                          >
                            <div className="text-[11px] font-semibold text-[#1A2E05] truncate">{item.name}</div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] text-[#3F6212] font-bold">₹{item.price}</span>
                              {inCart && (
                                <span className="text-[10px] font-bold px-1.5 rounded bg-[#3F6212] text-white">
                                  x{inCart.qty}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {draftItems.length > 0 && (
                      <div className="pt-2 border-t border-[#E3E7DF] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {draftItems.map((d) => (
                            <span
                              key={d.item.id}
                              className="inline-flex items-center gap-1 text-[10px] bg-[#F7F8F5] border border-[#E3E7DF] px-2 py-0.5 rounded-full"
                            >
                              <span>
                                {d.qty}x {d.item.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => decDraftItem(d.item.id)}
                                className="text-rose-600 hover:text-rose-700"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleSendKot}
                          className="px-3 py-1.5 rounded-lg bg-[#3F6212] hover:bg-[#365314] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <ChefHat className="w-3.5 h-3.5" />
                          Send KOT (₹{calcTotal(draftItems).toFixed(2)})
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1A2E05]">Main Dining</span>
                      <span className="text-[#656D5E]">{filteredTables.length} Tables</span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {filteredTables.map((t) => {
                        const isKot = t.status === 'kot';
                        const total = calcTotal(t.items);
                        return (
                          <div
                            key={t.id}
                            onClick={() => openTableMenu(t)}
                            className={`w-[74px] min-h-[82px] rounded-xl p-2 flex flex-col items-center justify-between cursor-pointer transition-all ${
                              isKot
                                ? 'bg-amber-50 border-2 border-amber-400 shadow-xs hover:scale-[1.03]'
                                : 'bg-slate-100/80 border border-dashed border-slate-300 hover:border-[#3F6212] hover:bg-[#ECFCCB]/40'
                            } ${moveSourceId === t.id ? 'ring-2 ring-[#3F6212]' : ''}`}
                          >
                            {isKot ? (
                              <>
                                <span className="text-[9px] font-semibold text-amber-800">Running</span>
                                <span className="text-xs font-bold text-[#1A2E05]">{t.number}</span>
                                <span className="text-[10px] font-mono font-semibold text-[#1A2E05]">
                                  ₹{total.toFixed(0)}
                                </span>
                                <div className="flex items-center gap-1 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSettleTable(t.id);
                                    }}
                                    title="Settle Bill"
                                    className="p-0.5 rounded bg-white border border-[#BEF264] text-[#1A2E05]"
                                  >
                                    <Printer className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openTableMenu(t);
                                    }}
                                    title="Add Items"
                                    className="p-0.5 rounded bg-white border border-[#BEF264] text-[#1A2E05]"
                                  >
                                    <Eye className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="my-auto text-center">
                                <div className="text-xs font-bold text-[#1A2E05]">{t.number}</div>
                                <div className="text-[9px] text-[#656D5E]">{t.seats} seats</div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Bill Settlement Dock */}
            <div className="w-full md:w-64 bg-white border-t md:border-t-0 md:border-l border-[#E3E7DF] flex flex-col justify-between shrink-0">
              <div>
                <div className="bg-gradient-to-r from-amber-500 to-amber-700 text-white px-3 py-2 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span>Bill Settlement</span>
                      <span className="text-[9px] bg-white/20 px-1.5 py-0.2 rounded-full">
                        {activeTables.length} Active
                      </span>
                    </div>
                    <div className="text-[9px] text-white/85">Running Tables &amp; Direct Payments</div>
                  </div>
                </div>

                <div className="px-3 py-2 border-b border-[#E3E7DF] flex items-center justify-between text-[11px] bg-[#F7F8F5]">
                  <span className="text-[#656D5E] font-medium">Total Pending:</span>
                  <span className="font-bold font-mono text-[#1A2E05]">₹{totalPending.toFixed(2)}</span>
                </div>

                <div className="p-2.5 space-y-2 max-h-[260px] overflow-y-auto">
                  {activeTables.length === 0 ? (
                    <div className="text-center py-6 text-[11px] text-[#656D5E]">
                      All bills settled! Click any table to start a new order.
                    </div>
                  ) : (
                    activeTables.map((t) => {
                      const amt = calcTotal(t.items);
                      return (
                        <div key={t.id} className="p-2.5 rounded-xl border border-[#E3E7DF] bg-white space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-md bg-[#3F6212] text-white text-[9px] font-bold flex items-center justify-center">
                                {t.number}
                              </span>
                              <div>
                                <div className="text-[11px] font-bold text-[#1A2E05]">Table {t.number}</div>
                                <div className="text-[9px] text-[#656D5E] font-mono">{t.billNo}</div>
                              </div>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#ECFCCB] text-[#3F6212] font-medium">
                              Active
                            </span>
                          </div>

                          <div className="space-y-0.5 text-[10px] text-[#4D5547]">
                            {t.items.map((it) => (
                              <div key={it.item.id} className="flex justify-between">
                                <span>
                                  {it.qty}x {it.item.name}
                                </span>
                                <span className="font-mono">₹{(it.item.price * it.qty).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="pt-1.5 border-t border-[#E3E7DF] flex items-center justify-between">
                            <span className="text-xs font-bold font-mono text-[#1A2E05]">₹{amt.toFixed(2)}</span>
                            <button
                              type="button"
                              onClick={() => openTableMenu(t)}
                              className="text-[10px] px-2 py-0.5 rounded border border-[#E3E7DF] hover:bg-[#F7F8F5] text-[#1A2E05] font-medium"
                            >
                              + Add Items
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSettleTable(t.id)}
                            className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors"
                          >
                            Settle Bill (₹{amt.toFixed(2)})
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="p-2 border-t border-[#E3E7DF] text-[9px] text-center text-[#656D5E] bg-[#F7F8F5]">
                Click any table or <strong>Settle Bill</strong> to test live POS
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
