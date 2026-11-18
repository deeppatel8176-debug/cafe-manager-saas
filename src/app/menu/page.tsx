'use client';

import React, { useState } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  X,
  Sparkles,
  Layers,
  IndianRupee,
  FolderTree,
  UtensilsCrossed,
  Tag,
  ArrowUpDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useCafeStore } from '@/lib/store/cafe-store';
import { toast } from '@/lib/store/toast-store';
import { MenuItem, Category } from '@/types';
import { formatCurrency } from '@/lib/utils';

export default function MenuPage() {
  const {
    categories,
    menuItems,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleItemAvailability,
    addCategory,
    deleteCategory,
    updateCategory,
  } = useCafeStore();

  const [activeTab, setActiveTab] = useState<'items' | 'categories'>('items');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Item Modal state
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState(categories[0]?.id || '');
  const [itemPrice, setItemPrice] = useState('220');
  const [itemSku, setItemSku] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [isVeg, setIsVeg] = useState(true);
  const [isBeverage, setIsBeverage] = useState(true);
  const [prepTime, setPrepTime] = useState(5);

  // Category Modal state
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [categoryDesc, setCategoryDesc] = useState('');
  const [categoryOrder, setCategoryOrder] = useState<number>(categories.length + 1);
  const [categoryIsBeverage, setCategoryIsBeverage] = useState(false);

  // Edit Category state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatSlug, setEditCatSlug] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');
  const [editCatOrder, setEditCatOrder] = useState<number>(1);
  const [editCatIsBeverage, setEditCatIsBeverage] = useState(false);
  const [editCatIsActive, setEditCatIsActive] = useState(true);

  // Edit Item state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemCat, setEditItemCat] = useState('');
  const [editItemPrice, setEditItemPrice] = useState('');
  const [editItemSku, setEditItemSku] = useState('');
  const [editItemDesc, setEditItemDesc] = useState('');
  const [editItemIsVeg, setEditItemIsVeg] = useState(true);
  const [editItemIsBeverage, setEditItemIsBeverage] = useState(false);
  const [editItemPrepTime, setEditItemPrepTime] = useState(5);

  // Filtered menu items
  const filteredItems = menuItems.filter((item) => {
    const matchCat = activeCategoryFilter === 'all' || item.category_id === activeCategoryFilter;
    const matchQuery =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  // Filtered categories
  const filteredCategories = categories.filter((cat) => {
    return (
      !searchQuery ||
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.slug.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleCategoryNameChange = (name: string) => {
    setCategoryName(name);
    // Auto-generate slug
    const generated = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setCategorySlug(generated);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName) return;

    addCategory({
      name: categoryName,
      slug: categorySlug || `cat-${Date.now()}`,
      description: categoryDesc,
      display_order: Number(categoryOrder) || 1,
      is_active: true,
      is_beverage: categoryIsBeverage,
    });

    setCategoryName('');
    setCategorySlug('');
    setCategoryDesc('');
    setCategoryIsBeverage(false);
    setShowAddCategoryModal(false);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setEditCatName(cat.name);
    setEditCatSlug(cat.slug);
    setEditCatDesc(cat.description || '');
    setEditCatOrder(cat.display_order);
    setEditCatIsBeverage(cat.is_beverage ?? false);
    setEditCatIsActive(cat.is_active);
  };

  const handleUpdateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editCatName) return;
    updateCategory(editingCategory.id, {
      name: editCatName,
      slug: editCatSlug || editingCategory.slug,
      description: editCatDesc,
      display_order: Number(editCatOrder) || 1,
      is_active: editCatIsActive,
      is_beverage: editCatIsBeverage,
    });
    toast.success(`Category "${editCatName}" updated!`);
    setEditingCategory(null);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setEditItemName(item.name);
    setEditItemCat(item.category_id);
    setEditItemPrice(String(item.base_price));
    setEditItemSku(item.sku || '');
    setEditItemDesc(item.description || '');
    setEditItemIsVeg(item.is_veg);
    setEditItemIsBeverage(item.is_beverage);
    setEditItemPrepTime(item.prep_time_minutes || 5);
  };

  const handleUpdateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editItemName) return;
    updateMenuItem(editingItem.id, {
      name: editItemName,
      category_id: editItemCat,
      base_price: parseFloat(editItemPrice) || 0,
      sku: editItemSku,
      description: editItemDesc,
      is_veg: editItemIsVeg,
      is_beverage: editItemIsBeverage,
      prep_time_minutes: editItemPrepTime,
    });
    toast.success(`"${editItemName}" updated!`);
    setEditingItem(null);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCat = itemCat || categories[0]?.id;
    if (!itemName || !targetCat) return;

    addMenuItem({
      name: itemName,
      category_id: targetCat,
      base_price: parseFloat(itemPrice) || 0,
      sku: itemSku || `SKU-${Date.now().toString().slice(-4)}`,
      description: itemDesc,
      is_veg: isVeg,
      is_beverage: isBeverage,
      prep_time_minutes: prepTime,
      gst_rate: 5,
      is_available: true,
      is_featured: false,
      variants: [],
      addons: [],
    });

    setItemName('');
    setItemDesc('');
    setShowAddItemModal(false);
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
            Menu Engineering & Catalog
          </h1>
          <p className="text-xs text-zinc-500">
            Manage food & beverage catalog, categories, pricing, and real-time 86 availability
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCategoryOrder(categories.length + 1);
              setShowAddCategoryModal(true);
            }}
            className="border-amber-300 text-amber-900 hover:bg-amber-50"
          >
            <FolderTree className="w-4 h-4 mr-1.5 text-amber-700" />
            Add Category
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (categories.length === 0) {
                toast.warning(
                  'No Categories Found',
                  'Please create at least one category before adding menu items.'
                );
                setShowAddCategoryModal(true);
                return;
              }
              setItemCat(categories[0]?.id || '');
              setShowAddItemModal(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Menu Item
          </Button>
        </div>
      </div>

      {/* Main Tabs (Menu Items vs Categories Table) */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2">
        <button
          onClick={() => setActiveTab('items')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'items'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          Menu Items ({menuItems.length})
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'categories'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          Categories Table ({categories.length})
        </button>
      </div>

      {/* =========================================================================
          TAB 1: MENU ITEMS
      ========================================================================= */}
      {activeTab === 'items' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200 shadow-sm">
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items by name or SKU..."
                className="pl-9 h-10 text-xs rounded-lg"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs">
              <button
                onClick={() => setActiveCategoryFilter('all')}
                className={`px-3 py-1.5 font-bold rounded-lg transition-all ${
                  activeCategoryFilter === 'all'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                All Items ({menuItems.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 font-semibold rounded-lg transition-all ${
                    activeCategoryFilter === cat.id
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Items Table */}
          <Card className="border-amber-200/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Item Name & SKU</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Base Price</th>
                    <th className="py-3 px-4">Variants / Addons</th>
                    <th className="py-3 px-4">Prep Time</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-zinc-400">
                        {categories.length === 0 ? (
                          <div className="space-y-2">
                            <p className="font-semibold text-zinc-700">No categories created yet!</p>
                            <p className="text-xs text-zinc-400">
                              Create a category first (e.g. Hot Coffees, Cold Brews, Pizzas, Paninis) to organize your menu.
                            </p>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setShowAddCategoryModal(true)}
                              className="mt-2"
                            >
                              <FolderTree className="w-4 h-4 mr-1.5" />
                              Create First Category
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p>No menu items in catalog yet.</p>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setItemCat(categories[0]?.id || '');
                                setShowAddItemModal(true);
                              }}
                              className="mt-1"
                            >
                              <Plus className="w-4 h-4 mr-1.5" />
                              Add First Menu Item
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center justify-center w-3 h-3 border rounded-sm ${
                                item.is_veg ? 'border-emerald-600 bg-white' : 'border-rose-600 bg-white'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                            </span>
                            <div>
                              <span className="font-bold text-zinc-900 block">{item.name}</span>
                              <span className="text-[10px] text-zinc-400 font-mono">{item.sku}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-zinc-600">
                          {categories.find((c) => c.id === item.category_id)?.name || 'General'}
                        </td>

                        <td className="py-3 px-4">
                          <Badge variant="outline" className="text-[10px]">
                            {item.is_beverage ? 'Beverage' : 'Food'}
                          </Badge>
                        </td>

                        <td className="py-3 px-4 font-bold text-zinc-900">
                          {formatCurrency(item.base_price)}
                        </td>

                        <td className="py-3 px-4 text-zinc-500">
                          {item.variants && item.variants.length > 0
                            ? `${item.variants.length} Sizes`
                            : 'Standard'}
                          {item.addons && item.addons.length > 0 ? ` • ${item.addons.length} Addons` : ''}
                        </td>

                        <td className="py-3 px-4 text-zinc-600">{item.prep_time_minutes} mins</td>

                        <td className="py-3 px-4">
                          <button
                            onClick={() => toggleItemAvailability(item.id)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                              item.is_available
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                            }`}
                          >
                            {item.is_available ? 'In Stock (Available)' : '86 Out of Stock'}
                          </button>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditItem(item)}
                              className="h-7 px-2 text-zinc-400 hover:text-amber-600"
                              title="Edit item"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteMenuItem(item.id)}
                              className="h-7 px-2 text-zinc-400 hover:text-rose-600"
                              title="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* =========================================================================
          TAB 2: CATEGORIES TABLE
      ========================================================================= */}
      {activeTab === 'categories' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Categories Table Header & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-zinc-200 shadow-sm">
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search categories..."
                className="pl-9 h-10 text-xs rounded-lg"
              />
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCategoryOrder(categories.length + 1);
                setShowAddCategoryModal(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add New Category
            </Button>
          </div>

          <Card className="border-amber-200/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Category Name</th>
                    <th className="py-3 px-4">Slug / Identifier</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Linked Menu Items</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Station</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-400">
                        <div className="space-y-2">
                          <FolderTree className="w-10 h-10 text-zinc-300 mx-auto" />
                          <p className="font-semibold text-zinc-700">No categories created yet!</p>
                          <p className="text-xs text-zinc-400">
                            Add categories to group your menu items (e.g. Hot Coffees, Cold Brews, Sandwiches, Desserts).
                          </p>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setShowAddCategoryModal(true)}
                            className="mt-2"
                          >
                            <Plus className="w-4 h-4 mr-1.5" />
                            Add First Category
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((cat) => {
                      const itemCount = menuItems.filter((m) => m.category_id === cat.id).length;

                      return (
                        <tr key={cat.id} className="hover:bg-zinc-50/70 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-zinc-500">
                            #{cat.display_order}
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-bold text-zinc-900 block">{cat.name}</span>
                          </td>

                          <td className="py-3 px-4 font-mono text-zinc-500 text-[11px]">
                            {cat.slug}
                          </td>

                          <td className="py-3 px-4 text-zinc-600 max-w-xs truncate">
                            {cat.description || '-'}
                          </td>

                          <td className="py-3 px-4">
                            <Badge variant="secondary" className="font-semibold">
                              {itemCount} {itemCount === 1 ? 'item' : 'items'}
                            </Badge>
                          </td>

                          <td className="py-3 px-4">
                            <Badge variant={cat.is_active ? 'success' : 'destructive'} className="text-[10px]">
                              {cat.is_active ? 'Active' : 'Disabled'}
                            </Badge>
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                cat.is_beverage
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-orange-100 text-orange-700'
                              }`}
                            >
                              {cat.is_beverage ? '☕ Bar' : '🥪 Kitchen'}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditCategory(cat)}
                                className="h-7 px-2 text-zinc-400 hover:text-amber-600"
                                title="Edit category"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (itemCount > 0) {
                                    if (
                                      !confirm(
                                        `This category has ${itemCount} linked menu items. Are you sure you want to delete it?`
                                      )
                                    )
                                      return;
                                  }
                                  deleteCategory(cat.id);
                                }}
                                className="h-7 px-2 text-zinc-400 hover:text-rose-600"
                                title="Delete category"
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
        </div>
      )}

      {/* =========================================================================
          MODAL 1: ADD CATEGORY MODAL
      ========================================================================= */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-amber-700" />
                <h3 className="font-bold text-sm text-zinc-900">Add Menu Category</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Category Name *
                </label>
                <Input
                  value={categoryName}
                  onChange={(e) => handleCategoryNameChange(e.target.value)}
                  placeholder="e.g. Hot Specialty Coffees, Sandwiches, Desserts"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Slug / URL Key *
                  </label>
                  <Input
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    placeholder="e.g. hot-coffees"
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Display Order
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={categoryOrder}
                    onChange={(e) => setCategoryOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={categoryDesc}
                  onChange={(e) => setCategoryDesc(e.target.value)}
                  placeholder="e.g. Espresso-based handcrafted brews..."
                  className="w-full rounded-lg border border-zinc-200 p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Station Type Toggle */}
              <div>
                <label className="font-semibold text-zinc-700 block mb-2">
                  Kitchen Station *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCategoryIsBeverage(false)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 px-3 text-xs font-semibold transition-all ${
                      !categoryIsBeverage
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300'
                    }`}
                  >
                    🥪 Kitchen
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryIsBeverage(true)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 px-3 text-xs font-semibold transition-all ${
                      categoryIsBeverage
                        ? 'border-amber-500 bg-amber-50 text-amber-700'
                        : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300'
                    }`}
                  >
                    ☕ Bar / Cashier
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-zinc-400">
                  {categoryIsBeverage
                    ? 'Items route to Cashier/Bar for Brews & Drinks'
                    : 'Items route to Kitchen for food preparation'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAddCategoryModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Category
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: ADD MENU ITEM MODAL
      ========================================================================= */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateItem}
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-5 space-y-4 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Add New Menu Item</h3>
              <button
                type="button"
                onClick={() => setShowAddItemModal(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Item Name *</label>
                  <Input
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Vanilla Bean Latte"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Category *</label>
                  <select
                    value={itemCat}
                    onChange={(e) => setItemCat(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-zinc-200 rounded-lg text-xs"
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Base Price (₹) *</label>
                  <Input
                    type="number"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">SKU Code</label>
                  <Input
                    value={itemSku}
                    onChange={(e) => setItemSku(e.target.value)}
                    placeholder="COF-LAT-05"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Prep Time (min)</label>
                  <Input
                    type="number"
                    value={prepTime}
                    onChange={(e) => setPrepTime(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Ingredients or taste notes..."
                  className="w-full rounded-lg border border-zinc-200 p-2 text-xs"
                />
              </div>

              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isVeg}
                    onChange={(e) => setIsVeg(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Vegetarian (Green Dot)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isBeverage}
                    onChange={(e) => setIsBeverage(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>Beverage Item</span>
                </label>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddItemModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Item
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: EDIT CATEGORY MODAL
      ========================================================================= */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleUpdateCategory}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-sm text-zinc-900">Edit Category</h3>
              </div>
              <button type="button" onClick={() => setEditingCategory(null)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Category Name *</label>
                <Input
                  value={editCatName}
                  onChange={(e) => {
                    setEditCatName(e.target.value);
                    setEditCatSlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
                  }}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Slug</label>
                  <Input value={editCatSlug} onChange={(e) => setEditCatSlug(e.target.value)} />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Display Order</label>
                  <Input type="number" min={1} value={editCatOrder} onChange={(e) => setEditCatOrder(Number(e.target.value))} />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editCatDesc}
                  onChange={(e) => setEditCatDesc(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 p-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Station Type */}
              <div>
                <label className="font-semibold text-zinc-700 block mb-2">Kitchen Station</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditCatIsBeverage(false)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 px-3 text-xs font-semibold transition-all ${
                      !editCatIsBeverage ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300'
                    }`}
                  >
                    🥪 Kitchen
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditCatIsBeverage(true)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2.5 px-3 text-xs font-semibold transition-all ${
                      editCatIsBeverage ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300'
                    }`}
                  >
                    ☕ Bar / Cashier
                  </button>
                </div>
              </div>

              {/* Active status */}
              <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                <input
                  type="checkbox"
                  checked={editCatIsActive}
                  onChange={(e) => setEditCatIsActive(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span>Active (visible to customers)</span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingCategory(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Update Category</Button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: EDIT MENU ITEM MODAL
      ========================================================================= */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleUpdateItem}
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-5 space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-sm text-zinc-900">Edit Menu Item</h3>
              </div>
              <button type="button" onClick={() => setEditingItem(null)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Item Name *</label>
                  <Input value={editItemName} onChange={(e) => setEditItemName(e.target.value)} required />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Category *</label>
                  <select
                    value={editItemCat}
                    onChange={(e) => setEditItemCat(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-zinc-200 rounded-lg text-xs"
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Base Price (₹) *</label>
                  <Input type="number" value={editItemPrice} onChange={(e) => setEditItemPrice(e.target.value)} required />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">SKU Code</label>
                  <Input value={editItemSku} onChange={(e) => setEditItemSku(e.target.value)} placeholder="COF-LAT-05" />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">Prep Time (min)</label>
                  <Input type="number" value={editItemPrepTime} onChange={(e) => setEditItemPrepTime(Number(e.target.value))} />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={editItemDesc}
                  onChange={(e) => setEditItemDesc(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 p-2 text-xs"
                />
              </div>

              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={editItemIsVeg}
                    onChange={(e) => setEditItemIsVeg(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Vegetarian (Green Dot)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={editItemIsBeverage}
                    onChange={(e) => setEditItemIsBeverage(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>Beverage Item</span>
                </label>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingItem(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Update Item</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
