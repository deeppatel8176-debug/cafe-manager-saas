'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  X,
  ChefHat,
  Receipt,
  Check,
  ShoppingBag,
  Sparkles,
  Utensils,
  Clock,
  IndianRupee,
  Layers,
  Percent,
  Printer,
} from 'lucide-react';
import { CafeTable, Category, MenuItem, MenuItemVariant, Addon, Order, OrderItem, CafeSettings } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export interface ModalCartItem {
  cartId: string;
  menuItem: MenuItem;
  variant?: MenuItemVariant;
  addons: Addon[];
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

interface TableMenuModalProps {
  table: CafeTable;
  existingOrder?: Order | null;
  menuItems: MenuItem[];
  categories: Category[];
  settings: CafeSettings;
  isOpen: boolean;
  onClose: () => void;
  onSendKot: (items: ModalCartItem[], notes?: string) => void;
  onProceedToSettlement: (orderToSettle: Order, newItems?: ModalCartItem[]) => void;
  hideSettlement?: boolean;
}

export function TableMenuModal({
  table,
  existingOrder,
  menuItems,
  categories,
  settings,
  isOpen,
  onClose,
  onSendKot,
  onProceedToSettlement,
  hideSettlement = false,
}: TableMenuModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [cartItems, setCartItems] = useState<ModalCartItem[]>([]);
  const [orderNotes, setOrderNotes] = useState('');

  // Item customization dialog state
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<MenuItemVariant | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [itemNote, setItemNote] = useState('');
  const [showConfirmKotModal, setShowConfirmKotModal] = useState(false);

  // Mobile tab state: 'menu' | 'cart'
  const [mobileTab, setMobileTab] = useState<'menu' | 'cart'>('menu');

  // Reset local state when opened or table changes
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setActiveCategory('all');
      setCartItems([]);
      setOrderNotes('');
      setMobileTab('menu');
    }
  }, [isOpen, table.id]);

  // Filtered menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.is_available) return false;
      const matchCat = activeCategory === 'all' || item.category_id === activeCategory;
      const matchSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        item.sku?.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase().trim());
      return matchCat && matchSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  // Handle adding an item to cart
  const handleItemClick = (item: MenuItem) => {
    if ((item.variants && item.variants.length > 0) || (item.addons && item.addons.length > 0)) {
      setCustomizingItem(item);
      setSelectedVariant(item.variants?.find((v) => v.is_default) || item.variants?.[0]);
      setSelectedAddons([]);
      setItemNote('');
    } else {
      addItemToCart(item);
    }
  };

  const addItemToCart = (
    item: MenuItem,
    variant?: MenuItemVariant,
    addons: Addon[] = [],
    notes = ''
  ) => {
    const basePrice = variant ? variant.price : item.base_price;
    const addonsPrice = addons.reduce((sum, a) => sum + a.price, 0);
    const unitPrice = basePrice + addonsPrice;

    const addonIds = addons.map((a) => a.id).sort().join(',');
    const existingIndex = cartItems.findIndex(
      (ci) =>
        ci.menuItem.id === item.id &&
        ci.variant?.id === variant?.id &&
        ci.addons.map((a) => a.id).sort().join(',') === addonIds
    );

    if (existingIndex > -1) {
      setCartItems((prev) =>
        prev.map((ci, idx) =>
          idx === existingIndex
            ? { ...ci, quantity: ci.quantity + 1, subtotal: (ci.quantity + 1) * ci.unitPrice }
            : ci
        )
      );
    } else {
      const newCartItem: ModalCartItem = {
        cartId: `mci-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        menuItem: item,
        variant,
        addons,
        quantity: 1,
        unitPrice,
        subtotal: unitPrice,
        notes,
      };
      setCartItems((prev) => [...prev, newCartItem]);
    }
  };

  const handleConfirmCustomization = () => {
    if (!customizingItem) return;
    addItemToCart(customizingItem, selectedVariant, selectedAddons, itemNote);
    setCustomizingItem(null);
  };

  const updateQuantity = (cartId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((ci) => {
          if (ci.cartId === cartId) {
            const newQty = ci.quantity + delta;
            return newQty > 0
              ? { ...ci, quantity: newQty, subtotal: newQty * ci.unitPrice }
              : null;
          }
          return ci;
        })
        .filter(Boolean) as ModalCartItem[]
    );
  };

  const removeCartItem = (cartId: string) => {
    setCartItems((prev) => prev.filter((ci) => ci.cartId !== cartId));
  };

  // Calculations
  const newItemsSubtotal = useMemo(() => {
    return cartItems.reduce((sum, ci) => sum + ci.subtotal, 0);
  }, [cartItems]);

  const gstRate = Number(settings.default_cgst_rate ?? 2.5) + Number(settings.default_sgst_rate ?? 2.5);
  const newItemsTax = Math.round(newItemsSubtotal * (gstRate / 100) * 100) / 100;
  const newItemsTotal = newItemsSubtotal + newItemsTax;

  const previousTotal = useMemo(() => {
    if (!existingOrder) return 0;
    const directTotal = Number(existingOrder.total_amount) || 0;
    if (directTotal > 0) return directTotal;
    if (existingOrder.items && existingOrder.items.length > 0) {
      return existingOrder.items.reduce(
        (sum, it) => sum + (Number(it.subtotal) || (Number(it.unit_price) * Number(it.quantity)) || 0),
        0
      );
    }
    return Number(existingOrder.subtotal) || 0;
  }, [existingOrder]);

  const combinedTotal = previousTotal + newItemsTotal;

  // Handle Send KOT button - Opens small confirmation modal instead of heavy KOT preview
  const handleSendKotClick = () => {
    if (cartItems.length === 0) return;
    setShowConfirmKotModal(true);
  };

  const handleConfirmSendKot = () => {
    setShowConfirmKotModal(false);
    onSendKot(cartItems, orderNotes);
  };

  // Handle Settle & Bill button
  const handleSettleClick = () => {
    if (existingOrder) {
      onProceedToSettlement(existingOrder, cartItems);
    } else {
      if (cartItems.length === 0) return;
      // Synthesize a temporary order for direct settlement
      const tempOrder: Order = {
        id: `ord-${Date.now()}`,
        order_number: `${settings.invoice_prefix}${settings.next_invoice_number}`,
        kot_number: `${settings.kot_prefix}${settings.next_kot_number}`,
        order_type: 'dine_in',
        table_id: table.id,
        table,
        order_status: 'preparing',
        payment_status: 'unpaid',
        subtotal: newItemsSubtotal,
        discount_amount: 0,
        tax_amount: newItemsTax,
        cgst_amount: newItemsTax / 2,
        sgst_amount: newItemsTax / 2,
        round_off: 0,
        total_amount: newItemsTotal,
        notes: orderNotes,
        items: cartItems.map((ci) => ({
          id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          order_id: '',
          menu_item_id: ci.menuItem.id,
          variant_id: ci.variant?.id,
          item_name: ci.menuItem.name,
          variant_name: ci.variant?.name,
          unit_price: ci.unitPrice,
          quantity: ci.quantity,
          subtotal: ci.subtotal,
          special_instructions: ci.notes,
          item_status: 'preparing',
        })),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      onProceedToSettlement(tempOrder, cartItems);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 select-none animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[92vh] max-h-[820px] flex flex-col overflow-hidden border border-[#E3E7DF]">
        {/* =========================================================================
            MODAL HEADER: Table Title, Badges & Close Button
        ========================================================================= */}
        <div className="bg-gradient-to-r from-amber-700 to-amber-800 text-white px-4 py-3 flex items-center justify-between shadow-xs shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm">
              <Utensils className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight leading-none">
                  Table {table.table_number}
                </h3>
                <span className="text-[11px] font-semibold bg-white/20 px-2 py-0.5 rounded-full">
                  {table.section_name || 'AC Hall'}
                </span>
                {existingOrder && (
                  <span className="text-[11px] font-black bg-amber-300 text-[#1A2E05] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                    <Clock className="w-3 h-3" />
                    Running KOT ({formatCurrency(previousTotal)})
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#ECFCCB]/90 mt-0.5">
                {existingOrder
                  ? 'Add items to active table or proceed straight to bill settlement'
                  : 'Select menu items to punch KOT or settle bill'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            title="Close (ESC)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile View Tab Switcher (Visible on < lg screens) */}
        <div className="lg:hidden flex bg-[#F7F8F5] border-b border-[#E3E7DF] p-1 gap-1 shrink-0">
          <button
            onClick={() => setMobileTab('menu')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
              mobileTab === 'menu'
                ? 'bg-[#3F6212] text-white shadow-xs'
                : 'text-zinc-700 hover:bg-white'
            }`}
          >
            ☕ Menu ({filteredItems.length})
          </button>
          <button
            onClick={() => setMobileTab('cart')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
              mobileTab === 'cart'
                ? 'bg-[#3F6212] text-white shadow-xs'
                : 'text-zinc-700 hover:bg-white'
            }`}
          >
            🛒 Cart ({cartItems.length}) • {formatCurrency(combinedTotal)}
          </button>
        </div>

        {/* =========================================================================
            MODAL BODY: 2-Column Layout (Left: Search + Menu | Right: Cart + Bill)
        ========================================================================= */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-[#F7F8F5]">
          {/* -----------------------------------------------------------------------
              LEFT SECTION: SEARCH BAR, CATEGORY TABS & MENU ITEMS GRID
          ----------------------------------------------------------------------- */}
          <div
            className={`flex-1 flex flex-col overflow-hidden border-r border-[#E3E7DF]/70 ${
              mobileTab === 'cart' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* SEARCH BAR (Highlight Feature) */}
            <div className="p-3 bg-white border-b border-[#E3E7DF] flex items-center gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-zinc-400" />
                <Input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search coffee, panini, pizza, burger, mojito... (Type to filter)"
                  className="pl-10 pr-9 h-10 bg-[#F7F8F5] border-[#E3E7DF] text-xs rounded-xl focus:bg-white focus:border-[#3F6212] font-medium"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-3 text-zinc-400 hover:text-[#656D5E]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <span className="text-xs font-bold text-[#1A2E05] bg-[#F7F8F5] border border-[#E3E7DF] px-2.5 py-2 rounded-xl hidden sm:inline-block shrink-0">
                {filteredItems.length} Available
              </span>
            </div>

            {/* CATEGORY FILTER TABS */}
            <div className="bg-white border-b border-[#E3E7DF] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              <button
                onClick={() => setActiveCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                  activeCategory === 'all'
                    ? 'bg-[#3F6212] text-white shadow-xs'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                All Items
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    activeCategory === cat.id
                      ? 'bg-[#3F6212] text-white shadow-xs'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* MENU ITEMS GRID */}
            <div className="flex-1 p-3 overflow-y-auto">
              {filteredItems.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                  <ShoppingBag className="w-12 h-12 stroke-[1.2] text-zinc-300 mb-2" />
                  <p className="text-xs font-bold text-zinc-700">No items found</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Try searching with another keyword or pick another category.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {filteredItems.map((item) => {
                    const hasOptions =
                      (item.variants && item.variants.length > 0) ||
                      (item.addons && item.addons.length > 0);
                    const inCartCount = cartItems
                      .filter((ci) => ci.menuItem.id === item.id)
                      .reduce((sum, ci) => sum + ci.quantity, 0);

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleItemClick(item)}
                        className={`group relative flex flex-col justify-between p-3 rounded-xl border bg-white transition-all cursor-pointer shadow-2xs hover:border-[#BEF264] hover:shadow-md hover:-translate-y-0.5 active:scale-98 ${
                          inCartCount > 0 ? 'border-[#3F6212] bg-[#F7F8F5]/40 ring-1 ring-[#4D7C0F]' : 'border-[#E3E7DF]'
                        }`}
                      >
                        {/* Top: Veg dot & Price */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className={`inline-flex items-center justify-center w-3 h-3 border rounded-xs ${
                                item.is_veg
                                  ? 'border-emerald-600 bg-white'
                                  : 'border-rose-600 bg-white'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                            </span>

                            <span className="font-mono font-black text-xs text-[#1A2E05]">
                              {formatCurrency(item.base_price)}
                            </span>
                          </div>

                          <h4 className="font-bold text-xs text-[#1A2E05] group-hover:text-[#1A2E05] line-clamp-2 leading-snug">
                            {item.name}
                          </h4>

                          {item.description && (
                            <p className="text-[10px] text-zinc-400 line-clamp-1 mt-0.5">
                              {item.description}
                            </p>
                          )}
                        </div>

                        {/* Bottom: Options / In-Cart count / Quick Add */}
                        <div className="pt-2 mt-2 border-t border-[#E3E7DF] flex items-center justify-between text-[10px]">
                          {hasOptions ? (
                            <span className="text-[#3F6212] font-bold flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" /> Options
                            </span>
                          ) : (
                            <span className="text-[#656D5E] font-semibold group-hover:text-[#3F6212]">
                              + Add
                            </span>
                          )}

                          {inCartCount > 0 && (
                            <span className="font-bold text-[10px] bg-[#3F6212] text-white rounded-full px-2 py-0.2">
                              {inCartCount} in cart
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Bottom Sticky Action Pill */}
            {cartItems.length > 0 && mobileTab === 'menu' && (
              <div className="lg:hidden p-2.5 bg-white border-t border-[#E3E7DF]">
                <button
                  onClick={() => setMobileTab('cart')}
                  className="w-full bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl p-2.5 flex items-center justify-between shadow-md active:scale-98 font-bold text-xs"
                >
                  <span>🛒 {cartItems.length} items added</span>
                  <span>{formatCurrency(newItemsTotal)} • View Bill →</span>
                </button>
              </div>
            )}
          </div>

          {/* -----------------------------------------------------------------------
              RIGHT SECTION: TABLE CART & BILL SETTLEMENT DOCK
          ----------------------------------------------------------------------- */}
          <div
            className={`w-full lg:w-96 flex flex-col bg-white overflow-hidden shrink-0 ${
              mobileTab === 'menu' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Dock Header */}
            <div className="p-3 bg-[#F7F8F5]/80 border-b border-[#E3E7DF] flex items-center justify-between shrink-0">
              <div>
                <h4 className="font-bold text-xs text-[#1A2E05] flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#3F6212]" />
                  Order & Bill for Table {table.table_number}
                </h4>
                <span className="text-[10px] text-[#656D5E]">
                  {table.section_name} • {table.capacity} Guests
                </span>
              </div>

              {cartItems.length > 0 && (
                <button
                  onClick={() => setCartItems([])}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Clear New
                </button>
              )}
            </div>

            {/* Scrollable Items Container */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* ALREADY ORDERED ITEMS (If table was already running KOT) */}
              {existingOrder && existingOrder.items && existingOrder.items.length > 0 && (
                <div className="bg-[#F7F8F5]/90 rounded-xl border border-[#E3E7DF] p-2.5 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between font-black text-xs text-[#1A2E05] pb-1 border-b border-[#E3E7DF]">
                    <span className="flex items-center gap-1 text-emerald-700">
                      <Check className="w-3.5 h-3.5" />
                      Already Placed Items ({existingOrder.items.length}):
                    </span>
                    <span className="font-mono text-[#1A2E05] font-bold">
                      {formatCurrency(previousTotal)}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    {existingOrder.items.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between bg-white/80 px-2 py-1 rounded border border-[#E3E7DF] text-[11px]"
                      >
                        <span className="font-medium text-zinc-800 truncate max-w-[170px]">
                          {it.quantity}x {it.item_name}
                        </span>
                        <span className="font-mono font-bold text-[#1A2E05]">
                          ₹{it.subtotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* NEWLY SELECTED ITEMS LIST */}
              <div>
                {existingOrder && (
                  <div className="text-[11px] font-bold text-[#1A2E05] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <Plus className="w-3 h-3 text-[#3F6212]" />
                    New Items to Add:
                  </div>
                )}

                {cartItems.length === 0 ? (
                  <div className="py-8 text-center text-zinc-400">
                    <ShoppingBag className="w-10 h-10 stroke-[1.2] text-zinc-300 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-[#656D5E]">
                      {existingOrder ? 'No extra items selected' : 'No items selected yet'}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Click any item from the menu catalog on the left
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 divide-y divide-zinc-100">
                    {cartItems.map((ci) => (
                      <div key={ci.cartId} className="pt-2 first:pt-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <h5 className="font-bold text-xs text-[#1A2E05] leading-tight">
                              {ci.menuItem.name}
                            </h5>
                            {ci.variant && (
                              <span className="text-[10px] text-[#656D5E] font-medium block">
                                Size: {ci.variant.name}
                              </span>
                            )}
                            {ci.addons.length > 0 && (
                              <span className="text-[10px] text-[#3F6212] font-medium block">
                                + {ci.addons.map((a) => a.name).join(', ')}
                              </span>
                            )}
                            {ci.notes && (
                              <span className="text-[10px] text-zinc-400 italic block">
                                Note: {ci.notes}
                              </span>
                            )}
                          </div>

                          <span className="font-mono font-bold text-xs text-[#1A2E05]">
                            {formatCurrency(ci.subtotal)}
                          </span>
                        </div>

                        {/* Quantity Controls & Remove */}
                        <div className="flex items-center justify-between mt-1.5">
                          <div className="flex items-center gap-2 bg-zinc-100 rounded-lg p-0.5 border border-[#E3E7DF]">
                            <button
                              onClick={() => updateQuantity(ci.cartId, -1)}
                              className="w-5 h-5 rounded flex items-center justify-center hover:bg-white text-[#656D5E] transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold font-mono text-xs w-4 text-center">
                              {ci.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(ci.cartId, 1)}
                              className="w-5 h-5 rounded flex items-center justify-center hover:bg-white text-[#656D5E] transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            onClick={() => removeCartItem(ci.cartId)}
                            className="text-zinc-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* FINANCIAL SUMMARY & BILL SETTLEMENT ACTIONS */}
            <div className="p-3 bg-[#F7F8F5] border-t border-[#E3E7DF] space-y-2 shrink-0">
              {/* Financial Calculation */}
              <div className="space-y-1 text-xs">
                {existingOrder && (
                  <div className="flex justify-between text-[#656D5E]">
                    <span>Previous Order Total:</span>
                    <span className="font-mono font-semibold">
                      {formatCurrency(previousTotal)}
                    </span>
                  </div>
                )}

                {cartItems.length > 0 && (
                  <>
                    <div className="flex justify-between text-[#656D5E]">
                      <span>New Items Subtotal:</span>
                      <span className="font-mono font-semibold">
                        {formatCurrency(newItemsSubtotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[11px] text-[#656D5E]">
                      <span>GST ({gstRate}%):</span>
                      <span className="font-mono font-semibold">
                        {formatCurrency(newItemsTax)}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between font-bold text-sm text-[#1A2E05] pt-1.5 border-t border-[#E3E7DF]">
                  <span>Grand Total to Settle:</span>
                  <span className="font-mono text-base text-[#1A2E05] font-black">
                    {formatCurrency(combinedTotal)}
                  </span>
                </div>
              </div>

              {/* PRIMARY ACTION BUTTONS: Send KOT vs Settle & Bill */}
              <div className={hideSettlement ? 'grid grid-cols-1 pt-1' : 'grid grid-cols-2 gap-2 pt-1'}>
                <Button
                  variant={hideSettlement ? 'primary' : 'secondary'}
                  size="md"
                  onClick={handleSendKotClick}
                  disabled={cartItems.length === 0}
                  className="text-xs font-bold border border-[#D9F99D]"
                >
                  <ChefHat className={hideSettlement ? 'w-4 h-4 mr-1.5 text-white' : 'w-4 h-4 mr-1.5 text-[#3F6212]'} />
                  {existingOrder ? '+ Add KOT' : 'Send KOT'}
                </Button>

                {!hideSettlement && (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleSettleClick}
                    disabled={cartItems.length === 0 && !existingOrder}
                    className="text-xs font-bold"
                  >
                    <Receipt className="w-4 h-4 mr-1.5" />
                    Settle & Bill
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SUB-MODAL: ITEM CUSTOMIZATION (Size Variants & Addons)
      ========================================================================= */}
      {customizingItem && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <h4 className="font-bold text-sm text-[#1A2E05]">{customizingItem.name}</h4>
              <button
                onClick={() => setCustomizingItem(null)}
                className="text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Size Variants */}
            {customizingItem.variants && customizingItem.variants.length > 0 && (
              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">Portion / Size</label>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-between ${
                        selectedVariant?.id === v.id
                          ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05]'
                          : 'border-[#E3E7DF] text-zinc-700'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span className="font-mono">{formatCurrency(v.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Addons */}
            {customizingItem.addons && customizingItem.addons.length > 0 && (
              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">Add-ons</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {customizingItem.addons.map((ad) => {
                    const isChecked = selectedAddons.some((a) => a.id === ad.id);
                    return (
                      <div
                        key={ad.id}
                        onClick={() => {
                          if (isChecked) {
                            setSelectedAddons(selectedAddons.filter((a) => a.id !== ad.id));
                          } else {
                            setSelectedAddons([...selectedAddons, ad]);
                          }
                        }}
                        className={`p-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                          isChecked
                            ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05]'
                            : 'border-[#E3E7DF] text-zinc-700'
                        }`}
                      >
                        <span>{ad.name}</span>
                        <span className="font-mono font-bold">+ {formatCurrency(ad.price)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Special Instructions */}
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Kitchen Note</label>
              <Input
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="e.g. Less spicy, extra hot"
                className="text-xs h-8"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-[#E3E7DF]">
              <Button variant="ghost" size="sm" onClick={() => setCustomizingItem(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmCustomization}>
                Add to Cart
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CONFIRMATION POP-UP: Send KOT Direct Dispatch
      ========================================================================= */}
      {showConfirmKotModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 border border-[#E3E7DF] text-center space-y-4 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-[#ECFCCB] text-[#3F6212] flex items-center justify-center mx-auto shadow-sm">
              <Printer className="w-6 h-6 text-[#3F6212]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1A2E05]">Confirm Send KOT</h3>
              <p className="text-xs text-[#656D5E] mt-1">
                Send <b>{cartItems.reduce((s, i) => s + i.quantity, 0)} items</b> for <b>Table {table.table_number}</b>?
              </p>
              <div className="text-[11px] text-[#1A2E05] bg-[#F7F8F5] rounded-lg p-2.5 mt-2.5 text-left space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <span>☕</span>
                  <span>Barista &amp; Drinks &rarr; Cashier Bar KOT</span>
                </p>
                <p className="font-semibold flex items-center gap-1.5">
                  <span>🥪</span>
                  <span>Kitchen Food Items &rarr; Kitchen Station KOT</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setShowConfirmKotModal(false)}
                className="text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="button"
                onClick={handleConfirmSendKot}
                className="text-xs font-bold bg-[#3F6212] hover:bg-[#365314] text-white shadow-sm"
              >
                Confirm &amp; Print KOT
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

