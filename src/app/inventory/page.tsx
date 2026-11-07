'use client';

import React, { useState } from 'react';
import {
  Boxes,
  Plus,
  AlertTriangle,
  Search,
  X,
  Trash2,
  Package,
  Layers,
  IndianRupee,
  ShieldAlert,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { InventoryItem } from '@/types';
import { formatCurrency } from '@/lib/utils';

const DEFAULT_CATEGORIES = [
  'Coffee & Tea',
  'Dairy & Milk',
  'Bakery & Pastry',
  'Syrups & Flavors',
  'Beverage Raw',
  'Packaging & Disposables',
  'Kitchen Essentials',
];

const COMMON_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'box', 'pack'];

export default function InventoryPage() {
  const { inventory, addInventoryItem, updateStock, deleteInventoryItem } = useCafeStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Stock Adjustment Modal
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState<'add' | 'waste'>('add');

  // Add Item Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [unit, setUnit] = useState('kg');
  const [currentStock, setCurrentStock] = useState('10');
  const [minStockAlert, setMinStockAlert] = useState('2');
  const [costPerUnit, setCostPerUnit] = useState('250');
  const [supplierName, setSupplierName] = useState('');

  // Delete Confirmation Modal
  const [deleteItemTarget, setDeleteItemTarget] = useState<InventoryItem | null>(null);

  // Filtered inventory
  const filteredInventory = inventory.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  // KPI Calculations
  const totalItemsCount = inventory.length;
  const lowStockItems = inventory.filter((i) => i.current_stock <= i.min_stock_alert);
  const lowStockCount = lowStockItems.length;
  const totalValuation = inventory.reduce(
    (sum, item) => sum + (item.current_stock * item.cost_per_unit || 0),
    0
  );

  const categoriesInUse = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...inventory.map((i) => i.category)])
  );

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await addInventoryItem({
      name: name.trim(),
      sku: sku.trim() || `SKU-RAW-${Date.now().toString().slice(-4)}`,
      category: category || 'Raw Materials',
      unit: unit || 'kg',
      current_stock: parseFloat(currentStock) || 0,
      min_stock_alert: parseFloat(minStockAlert) || 2,
      cost_per_unit: parseFloat(costPerUnit) || 0,
      supplier_name: supplierName.trim() || undefined,
      is_active: true,
    });

    // Reset Form
    setName('');
    setSku('');
    setCurrentStock('10');
    setMinStockAlert('2');
    setCostPerUnit('250');
    setSupplierName('');
    setShowAddModal(false);
  };

  const handleStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || !adjustQty) return;
    const qtyNum = parseFloat(adjustQty);
    const finalDelta = adjustType === 'add' ? qtyNum : -qtyNum;
    updateStock(adjustItem.id, finalDelta);
    setAdjustItem(null);
    setAdjustQty('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteItemTarget) return;
    await deleteInventoryItem(deleteItemTarget.id);
    setDeleteItemTarget(null);
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 sm:w-6 sm:h-6 text-amber-700" />
            Inventory & Ingredient Stock
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Track coffee beans, dairy, syrups, packaging stock levels, safety alerts & recipe deductions
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowAddModal(true)}
          className="shadow-md shadow-amber-600/20 font-bold text-xs w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Raw Material / Ingredient
        </Button>
      </div>

      {/* KPI Statistic Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Ingredients
            </span>
            <span className="font-mono font-black text-2xl text-zinc-900 mt-1 block">
              {totalItemsCount}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className={`p-4 rounded-xl border shadow-sm flex items-center justify-between ${
          lowStockCount > 0 ? 'bg-rose-50 border-rose-200 text-rose-950' : 'bg-white border-zinc-200'
        }`}>
          <div>
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Low Stock Alerts
            </span>
            <span className={`font-mono font-black text-2xl mt-1 block ${
              lowStockCount > 0 ? 'text-rose-600' : 'text-zinc-900'
            }`}>
              {lowStockCount}
            </span>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            lowStockCount > 0 ? 'bg-rose-200 text-rose-800' : 'bg-emerald-50 text-emerald-700'
          }`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Stock Valuation
            </span>
            <span className="font-mono font-black text-2xl text-amber-950 mt-1 block">
              {formatCurrency(totalValuation)}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Active Categories
            </span>
            <span className="font-mono font-black text-2xl text-zinc-900 mt-1 block">
              {categoriesInUse.length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200 shadow-sm">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search raw ingredients by name, SKU, or category..."
            className="pl-9 h-10 text-xs rounded-lg"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs no-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 font-bold rounded-lg transition-all whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            All Items ({inventory.length})
          </button>
          {categoriesInUse.map((cat) => {
            const count = inventory.filter((i) => i.category === cat).length;
            if (count === 0 && selectedCategory !== cat) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 font-bold rounded-lg transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Table */}
      <Card className="border-amber-200/60 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Ingredient Name & SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Min Alert Threshold</th>
                <th className="py-3 px-4">Cost / Unit</th>
                <th className="py-3 px-4">Assigned Supplier</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
                        <Boxes className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-bold text-zinc-800">
                        No Raw Materials Registered Yet
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1 text-center">
                        Add your coffee beans, milk, syrups, cups and bakery ingredients to track current stock levels and get safety shortage alerts.
                      </p>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setShowAddModal(true)}
                        className="mt-4 font-bold text-xs"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add First Raw Material
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => {
                  const isLow = item.current_stock <= item.min_stock_alert;

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isLow ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-zinc-50/70'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <span className="font-bold text-zinc-900 block">{item.name}</span>
                        <span className="text-[10px] text-zinc-400 font-mono">{item.sku || 'N/A'}</span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-medium text-[11px]">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`font-mono font-bold text-sm ${
                            isLow ? 'text-rose-600' : 'text-zinc-900'
                          }`}
                        >
                          {Number(item.current_stock).toFixed(2)} {item.unit}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-zinc-500 font-mono">
                        {item.min_stock_alert} {item.unit}
                      </td>

                      <td className="py-3 px-4 font-mono text-zinc-700">
                        {formatCurrency(item.cost_per_unit)} / {item.unit}
                      </td>

                      <td className="py-3 px-4 text-zinc-600">
                        {item.supplier_name || 'Direct Wholesale'}
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant={isLow ? 'destructive' : 'success'}
                          className="text-[10px] capitalize"
                        >
                          {isLow ? 'Low Stock Alert' : 'In Stock'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAdjustItem(item);
                              setAdjustQty('1');
                            }}
                            className="h-7 text-xs border-amber-300 bg-amber-50/50 text-amber-900 hover:bg-amber-100 font-medium"
                          >
                            Adjust
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteItemTarget(item)}
                            className="h-7 px-2 text-zinc-400 hover:text-rose-600"
                            title="Delete Ingredient"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* MODAL 1: ADD RAW MATERIAL / INGREDIENT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateIngredient}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 border border-zinc-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-base text-zinc-900 flex items-center gap-2">
                  <Package className="w-4 h-4 text-amber-600" />
                  Add Raw Material / Ingredient
                </h3>
                <p className="text-xs text-zinc-500">
                  Register new ingredient to track inventory stock and low alerts
                </p>
              </div>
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
                <label className="font-bold text-zinc-700 block mb-1">
                  Ingredient Name *
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Arabica Dark Roast Coffee Beans, Amul Fresh Milk 1L, Vanilla Syrup"
                  className="text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    {DEFAULT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Unit of Measure *
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full h-9 rounded-lg border border-zinc-200 px-3 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Initial Stock *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    placeholder="10"
                    className="text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1 text-rose-900">
                    Min Alert Threshold *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(e.target.value)}
                    placeholder="2"
                    className="text-xs font-mono border-rose-200 bg-rose-50/30"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Cost / Unit (₹)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={costPerUnit}
                    onChange={(e) => setCostPerUnit(e.target.value)}
                    placeholder="250"
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    SKU / Code (Optional)
                  </label>
                  <Input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. BEAN-ARB-01"
                    className="text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Assigned Supplier (Optional)
                  </label>
                  <Input
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Amul Dairy, Direct Farm"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAddModal(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="font-bold text-xs shadow-sm"
              >
                Save Raw Material
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: STOCK ADJUSTMENT */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleStockAdjustment}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4 animate-in fade-in zoom-in-95 border border-zinc-200"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Adjust Stock Level</h3>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
                <p className="font-bold text-zinc-900">{adjustItem.name}</p>
                <p className="text-[11px] text-zinc-500 font-mono mt-0.5">
                  Current: {Number(adjustItem.current_stock).toFixed(2)} {adjustItem.unit}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustType('add')}
                  className={`flex-1 p-2 rounded-lg border font-bold text-xs transition-all ${
                    adjustType === 'add'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/30'
                      : 'border-zinc-200 text-zinc-600'
                  }`}
                >
                  + Restock In
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('waste')}
                  className={`flex-1 p-2 rounded-lg border font-bold text-xs transition-all ${
                    adjustType === 'waste'
                      ? 'border-rose-600 bg-rose-50 text-rose-800 ring-2 ring-rose-500/30'
                      : 'border-zinc-200 text-zinc-600'
                  }`}
                >
                  - Wastage / Out
                </button>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">
                  Quantity ({adjustItem.unit}) *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="text-xs font-mono font-bold"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100">
              <Button type="button" variant="ghost" size="sm" onClick={() => setAdjustItem(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" className="font-bold">
                Apply Stock Update
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: DELETE CONFIRMATION */}
      {deleteItemTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4 animate-in fade-in zoom-in-95 border border-zinc-200">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900 flex items-center gap-1.5 text-rose-700">
                <Trash2 className="w-4 h-4" />
                Delete Ingredient
              </h3>
              <button
                type="button"
                onClick={() => setDeleteItemTarget(null)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600">
              Are you sure you want to remove <b className="text-zinc-900">{deleteItemTarget.name}</b> from inventory? This will delete its stock records.
            </p>

            <div className="pt-2 flex justify-end gap-2 border-t border-zinc-100">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteItemTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleConfirmDelete}
                className="text-xs font-bold"
              >
                Delete Forever
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
