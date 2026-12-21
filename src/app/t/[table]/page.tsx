'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Utensils,
  ChevronRight,
  CheckCircle2,
  Bell,
  Clock,
  Sparkles,
  X,
  Phone,
  User,
  FileText,
  Check,
  Coffee,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  MenuItem,
  MenuItemVariant,
  Addon,
  Category,
  CafeTable,
  CafeSettings,
  Order,
} from '@/types';
import { formatCurrency } from '@/lib/utils';
import { toast } from '@/lib/store/toast-store';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

interface CartItem {
  cartId: string;
  menuItem: MenuItem;
  variant?: MenuItemVariant;
  addons: Addon[];
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

export default function CustomerTableMenuPage() {
  const params = useParams();
  const router = useRouter();
  const rawTableParam = (params?.table as string) || '';
  const decodedTableParam = decodeURIComponent(rawTableParam).trim();

  // State
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [table, setTable] = useState<CafeTable | null>(null);
  const [settings, setSettings] = useState<CafeSettings | null>(null);

  // Filters
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Cart
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Item customization modal
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<MenuItemVariant | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [itemNote, setItemNote] = useState('');

  // Checkout form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [cookingNotes, setCookingNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Placed order tracking
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [expandedDescIds, setExpandedDescIds] = useState<Record<string, boolean>>({});
  const [tenantParam, setTenantParam] = useState<string>('');
  const [qrToken, setQrToken] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [cafePlan, setCafePlan] = useState<string>('starter');
  const bellChannelRef = React.useRef<ReturnType<typeof supabase.channel> | null>(null);

  const toggleDesc = (id: string) => {
    setExpandedDescIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Load menu, tables & settings from cloud API
  useEffect(() => {
    async function initData() {
      try {
        const search = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const urlTenant = search?.get('tenant') || '';
        const urlToken = search?.get('token') || '';
        if (urlTenant) setTenantParam(urlTenant);
        if (urlToken) setQrToken(urlToken);

        const qs = urlTenant ? `?tenant_id=${encodeURIComponent(urlTenant)}` : '';
        const tblQsParams = new URLSearchParams();
        if (urlTenant) tblQsParams.set('tenant_id', urlTenant);
        if (decodedTableParam) tblQsParams.set('table', decodedTableParam);
        if (urlToken) tblQsParams.set('token', urlToken);
        const tblQs = `?${tblQsParams.toString()}`;

        const [catRes, menuRes, tblRes, setRes] = await Promise.all([
          fetch(`/api/categories${qs}`).then((r) => r.json()).catch(() => ({ categories: [] })),
          fetch(`/api/menu${qs}`).then((r) => r.json()).catch(() => ({ menuItems: [], menu_items: [] })),
          fetch(`/api/tables${tblQs}`).then((r) => r.json()).catch(() => ({ tables: [], verified: false })),
          fetch(`/api/settings${qs}`).then((r) => r.json()).catch(() => ({ settings: null })),
        ]);

        if (!tblRes?.verified || !Array.isArray(tblRes.tables) || tblRes.tables.length === 0) {
          setQrError(tblRes?.error || 'Invalid or tampered table QR code. Please scan the physical QR code on your table.');
          setLoading(false);
          return;
        }

        const loadedCats: Category[] = catRes.categories || [];
        const rawItems: MenuItem[] = menuRes.menuItems || menuRes.menu_items || menuRes.items || [];
        const loadedItems: MenuItem[] = rawItems
          .filter((i: MenuItem) => i && i.is_available !== false)
          .map((i: MenuItem) => ({
            ...i,
            base_price: Number(i.base_price) || 0,
            gst_rate: Number(i.gst_rate) || 5,
            variants: Array.isArray(i.variants)
              ? i.variants.map((v) => ({ ...v, price: Number(v.price) || 0 }))
              : i.variants,
            addons: Array.isArray(i.addons)
              ? i.addons.map((a) => ({ ...a, price: Number(a.price) || 0 }))
              : i.addons,
          }));
        const loadedTables: CafeTable[] = tblRes.tables || [];

        setCategories(loadedCats);
        setMenuItems(loadedItems);
        if (setRes.plan) setCafePlan(String(setRes.plan).toLowerCase());
        if (setRes.settings) {
          setSettings({
            ...setRes.settings,
            default_cgst_rate: Number(setRes.settings.default_cgst_rate ?? 2.5),
            default_sgst_rate: Number(setRes.settings.default_sgst_rate ?? 2.5),
          });
        }

        // Match table by table_number or id
        if (decodedTableParam) {
          const matched = loadedTables.find(
            (t) =>
              (t.table_number || '').toLowerCase() === decodedTableParam.toLowerCase() ||
              t.id === decodedTableParam ||
              (t.table_number || '').replace(/\D/g, '') === decodedTableParam.replace(/\D/g, '')
          );
          if (matched) {
            setTable(matched);
          } else {
            // Virtual table fallback
            setTable({
              id: `tbl-virtual-${decodedTableParam}`,
              table_number: decodedTableParam.toUpperCase().startsWith('T-')
                ? decodedTableParam.toUpperCase()
                : `T-${decodedTableParam}`,
              section_name: 'Dine-In',
              capacity: 4,
              status: 'available',
              sort_order: 99,
            });
          }
        }
      } catch (err) {
        console.error('Failed to load menu data:', err);
      } finally {
        setLoading(false);
      }
    }

    initData();
  }, [decodedTableParam]);

  // Pre-connect Realtime broadcast channel for instant (<100ms) waiter bell
  useEffect(() => {
    const tid = tenantParam || (table as any)?.tenant_id || (settings as any)?.tenant_id;
    if (!tid || !isSupabaseConfigured() || !supabase) return;
    if (cafePlan !== 'pro' && cafePlan !== 'enterprise') return;

    const ch = supabase.channel(`waiter-bell-${tid}`);
    ch.subscribe();
    bellChannelRef.current = ch;

    return () => {
      supabase.removeChannel(ch);
      bellChannelRef.current = null;
    };
  }, [tenantParam, table, settings, cafePlan]);

  // Filtered menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (activeCategory !== 'all' && item.category_id !== activeCategory) {
        return false;
      }
      if (vegOnly && !item.is_veg) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, vegOnly, searchQuery]);

  // Cart calculations
  const cartSubtotal = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  }, [cartItems]);

  const taxRates = Number(settings?.default_cgst_rate ?? 2.5) + Number(settings?.default_sgst_rate ?? 2.5);
  const taxAmount = (cartSubtotal * taxRates) / 100;
  const grandTotal = Math.round(cartSubtotal + taxAmount);
  const totalQuantity = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  // Cart helper to check if item is in cart
  const getItemQuantityInCart = (itemId: string) => {
    return cartItems
      .filter((ci) => ci.menuItem.id === itemId)
      .reduce((sum, ci) => sum + ci.quantity, 0);
  };

  // Add standard item to cart directly or open customization dialog
  const handleItemClick = (item: MenuItem) => {
    const hasVariants = item.variants && item.variants.length > 0;
    const hasAddons = item.addons && item.addons.length > 0;

    if (hasVariants || hasAddons) {
      setCustomizingItem(item);
      setSelectedVariant(item.variants?.[0]);
      setSelectedAddons([]);
      setItemNote('');
    } else {
      addToCartDirect(item);
    }
  };

  const addToCartDirect = (item: MenuItem) => {
    const existingIndex = cartItems.findIndex(
      (ci) => ci.menuItem.id === item.id && !ci.variant && ci.addons.length === 0
    );

    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      updated[existingIndex].subtotal = updated[existingIndex].quantity * item.base_price;
      setCartItems(updated);
    } else {
      setCartItems((prev) => [
        ...prev,
        {
          cartId: `cart-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          menuItem: item,
          addons: [],
          quantity: 1,
          unitPrice: item.base_price,
          subtotal: item.base_price,
        },
      ]);
    }
  };

  const handleConfirmCustomization = () => {
    if (!customizingItem) return;

    const basePrice = selectedVariant?.price ?? customizingItem.base_price;
    const addonsTotal = selectedAddons.reduce((s, a) => s + a.price, 0);
    const unitPrice = basePrice + addonsTotal;

    setCartItems((prev) => [
      ...prev,
      {
        cartId: `cart-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        menuItem: customizingItem,
        variant: selectedVariant,
        addons: selectedAddons,
        quantity: 1,
        unitPrice,
        subtotal: unitPrice,
        notes: itemNote.trim() || undefined,
      },
    ]);

    setCustomizingItem(null);
  };

  const updateCartQuantity = (cartId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((ci) => {
          if (ci.cartId !== cartId) return ci;
          const newQty = ci.quantity + delta;
          if (newQty <= 0) return null;
          return {
            ...ci,
            quantity: newQty,
            subtotal: newQty * ci.unitPrice,
          };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  // Place order directly to Kitchen & POS
  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setOrderError('Please enter a valid 10-digit mobile number for order updates');
      return;
    }

    if (!customerName.trim()) {
      setOrderError('Please enter your name');
      return;
    }

    setOrderError('');
    setIsSubmitting(true);

    try {
      const orderPayload = {
        tenant_id: tenantParam || (table as any)?.tenant_id || (settings as any)?.tenant_id,
        qr_token: qrToken,
        order_type: 'dine_in',
        table_id: table?.id,
        table: table,
        customer: {
          name: customerName.trim(),
          phone: cleanPhone,
        },
        order_status: 'pending',
        payment_status: 'unpaid',
        subtotal: cartSubtotal,
        tax_amount: taxAmount,
        cgst_amount: taxAmount / 2,
        sgst_amount: taxAmount / 2,
        round_off: grandTotal - (cartSubtotal + taxAmount),
        total_amount: grandTotal,
        notes: cookingNotes.trim() || undefined,
        items: cartItems.map((ci) => ({
          menu_item_id: ci.menuItem.id,
          variant_id: ci.variant?.id,
          item_name: ci.menuItem.name,
          variant_name: ci.variant?.name,
          unit_price: ci.unitPrice,
          quantity: ci.quantity,
          subtotal: ci.subtotal,
          special_instructions: ci.notes,
          item_status: 'pending',
        })),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      if (!res.ok) {
        throw new Error('Failed to place order. Please try again or call staff.');
      }

      const data = await res.json();
      if (data.order) {
        setPlacedOrder(data.order);
        setCartItems([]);
        setShowCartDrawer(false);
        if (data.is_addon) {
          toast.success('Items Added to Order', `New items added to your active bill for Table ${table?.table_number || ''}!`);
        } else {
          toast.success('Order Sent to Cashier', `Order placed! Cashier will confirm & kitchen will prepare your food.`);
        }
      }
    } catch (err: any) {
      console.error('Order placement error:', err);
      setOrderError(err.message || 'Could not place order. Please call the captain.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCallWaiter = async () => {
    if (waiterCalled) return;
    setWaiterCalled(true);

    const tid = tenantParam || (table as any)?.tenant_id || (settings as any)?.tenant_id;
    const tblNum = table?.table_number || decodedTableParam || 'Dine-In';

    // 1. Instant WebSocket broadcast (<100ms)
    try {
      if (bellChannelRef.current) {
        bellChannelRef.current.send({
          type: 'broadcast',
          event: 'ring',
          payload: {
            id: `rt-${Date.now()}`,
            table_number: tblNum,
            created_at: new Date().toISOString(),
          },
        });
      }
    } catch {}

    // 2. Persist to DB for reliability & acknowledgment
    try {
      const res = await fetch('/api/waiter-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tid,
          table_number: tblNum,
          qr_token: qrToken,
        }),
      });
      if (res.ok) {
        toast.info('Waiter Bell Rung!', `Staff has been notified for Table ${table?.table_number || ''}`);
      } else {
        toast.info('Captain Notified', `Staff has been notified for Table ${table?.table_number || ''}`);
      }
    } catch {
      toast.info('Captain Notified', `Staff has been notified for Table ${table?.table_number || ''}`);
    }
    setTimeout(() => setWaiterCalled(false), 10000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex flex-col items-center justify-center p-6 text-center">
        <div className="h-16 w-16 rounded-full bg-[#F1F4EC] border border-[#D9F99D] flex items-center justify-center animate-pulse mb-4 shadow-sm">
          <img src={settings?.logo_url || '/logo.png'} alt="Logo" className="h-12 w-12 object-cover rounded-full" />
        </div>
        <h2 className="text-base font-bold text-zinc-800">Opening Digital Menu...</h2>
        <p className="text-xs text-[#656D5E] mt-1">Connecting to CafeSync Manager live kitchen</p>
      </div>
    );
  }

  if (qrError) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-6 space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6 text-rose-600" />
          </div>
          <h2 className="text-base font-bold text-[#1A2E05]">Invalid Table QR Code</h2>
          <p className="text-xs text-[#656D5E] leading-relaxed">
            {qrError}
          </p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN: ORDER CONFIRMATION / LIVE STATUS
  // ---------------------------------------------------------------------------
  if (placedOrder) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex flex-col max-w-md mx-auto shadow-2xl pb-12">
        {/* Top Header */}
        <div className="bg-gradient-to-b from-amber-600 to-amber-700 text-white p-6 text-center rounded-b-3xl shadow-lg relative">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm border border-white/30 animate-bounce">
            <Check className="w-8 h-8 text-white stroke-[3]" />
          </div>
          <span className="bg-white/25 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
            Order Sent to Kitchen
          </span>
          <h1 className="text-2xl font-black mt-2 tracking-tight">Order Placed!</h1>
          <p className="text-xs text-amber-100 mt-1">
            Our baristas & chefs are preparing your items fresh for Table{' '}
            <b>{table?.table_number || 'Dine-In'}</b>.
          </p>
        </div>

        {/* Order Details Card */}
        <div className="p-4 -mt-4">
          <div className="bg-white rounded-2xl p-5 shadow-xl border border-[#E3E7DF] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E7DF] pb-3">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">
                  Order Reference
                </span>
                <p className="text-base font-black text-[#1A2E05] font-mono">
                  #{placedOrder.order_number}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">
                  Kitchen Ticket
                </span>
                <p className="text-sm font-bold text-[#3F6212] bg-[#F7F8F5] px-2 py-0.5 rounded border border-[#E3E7DF]">
                  {placedOrder.kot_number}
                </p>
              </div>
            </div>

            {/* Live Progress Indicator */}
            <div className="bg-[#F7F8F5] border border-[#E3E7DF]/80 rounded-xl p-3.5 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-[#3F6212] text-white flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 animate-spin" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#1A2E05]">Status: Preparing in Kitchen</p>
                <p className="text-[11px] text-[#656D5E] leading-tight mt-0.5">
                  Items will be served at your table once ready.
                </p>
              </div>
            </div>

            {/* Ordered Items Summary */}
            <div>
              <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2">
                Items Ordered
              </h4>
              <div className="divide-y divide-zinc-100">
                {placedOrder.items?.map((it, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-[#1A2E05]">
                        {it.quantity}x {it.item_name}
                      </span>
                      {it.variant_name && (
                        <span className="text-[#656D5E] text-[11px] ml-1">
                          ({it.variant_name})
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-zinc-800 font-mono">
                      ₹{Number(it.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E3E7DF] pt-2 mt-2 flex items-center justify-between text-sm font-black">
                <span>Total Amount:</span>
                <span className="text-[#3F6212] font-mono">
                  ₹{Number(placedOrder.total_amount || 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Assistance Button (Pro & Enterprise plans only) */}
            {(cafePlan === 'pro' || cafePlan === 'enterprise') && (
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCallWaiter}
                  className="w-full border-[#D9F99D] text-[#1A2E05] hover:bg-[#F7F8F5] text-xs py-2.5 h-auto flex items-center justify-center gap-2"
                >
                  <Bell className="w-4 h-4 text-[#3F6212]" />
                  {waiterCalled ? 'Staff Notified! Coming to your table' : 'Call Captain / Waiter'}
                </Button>
              </div>
            )}
          </div>

          <div className="mt-4 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPlacedOrder(null);
                setCartItems([]);
              }}
              className="text-xs text-[#3F6212] hover:text-[#1A2E05] font-semibold"
            >
              + Order More Items for Table {table?.table_number}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MAIN SCREEN: CUSTOMER DIGITAL MENU
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col max-w-md mx-auto shadow-2xl pb-24 relative select-none">
      {/* Top Banner & Cafe Info */}
      <div className="bg-white border-b border-[#E3E7DF]/80 px-4 pt-4 pb-3 sticky top-0 z-30 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-11 w-11 rounded-full bg-[#F1F4EC] border border-[#E3E7DF] overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
              <img src={settings?.logo_url || '/logo.png'} alt="Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-sm font-black text-[#1A2E05] leading-tight">
                {settings?.cafe_name || 'CafeSync Manager'}
              </h1>
              <p className="text-[11px] text-[#656D5E]">
                {settings?.tagline || 'Specialty Coffee & Handcrafted Comfort Food'}
              </p>
            </div>
          </div>

          {/* Call Waiter Bell (Pro Feature) & Table Badge */}
          <div className="flex items-center gap-2 shrink-0">
            {(cafePlan === 'pro' || cafePlan === 'enterprise') && (
              <button
                type="button"
                onClick={handleCallWaiter}
                disabled={waiterCalled}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs active:scale-95 ${
                  waiterCalled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                }`}
                title="Ring Waiter Bell"
              >
                <Bell className={`w-3.5 h-3.5 ${waiterCalled ? 'text-emerald-600' : 'text-rose-600 animate-bounce'}`} />
                <span>{waiterCalled ? 'Called!' : 'Waiter'}</span>
              </button>
            )}

            <div className="bg-[#F7F8F5] border border-[#D9F99D]/80 rounded-xl px-2.5 py-1 text-right shadow-xs">
              <span className="text-[9px] font-bold text-[#3F6212] uppercase tracking-wider block">
                Dine-In Table
              </span>
              <span className="text-xs font-black text-[#1A2E05] font-mono">
                {table?.table_number || 'T-01'}
              </span>
            </div>
          </div>
        </div>

        {/* Search & Veg Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coffee, panini, shakes..."
              className="w-full bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl pl-8 pr-7 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`px-2.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shrink-0 ${
              vegOnly
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                : 'bg-white border-[#E3E7DF] text-[#656D5E] hover:bg-[#F7F8F5]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span>Veg Only</span>
          </button>
        </div>
      </div>

      {/* Sticky Category Pills */}
      <div className="bg-[#F7F8F5] px-4 py-2.5 border-b border-[#E3E7DF]/60 sticky top-[108px] z-20 overflow-x-auto no-scrollbar flex items-center gap-1.5 backdrop-blur-md bg-opacity-90">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
            activeCategory === 'all'
              ? 'bg-[#3F6212] text-white shadow-sm'
              : 'bg-white text-zinc-700 border border-[#E3E7DF]/60 hover:bg-[#F7F8F5]'
          }`}
        >
          All Items ({menuItems.length})
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
              activeCategory === cat.id
                ? 'bg-[#3F6212] text-white shadow-sm'
                : 'bg-white text-zinc-700 border border-[#E3E7DF]/60 hover:bg-[#F7F8F5]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Menu Item Cards */}
      <div className="p-4 space-y-3 flex-1">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12 px-4 bg-white rounded-2xl border border-dashed border-[#E3E7DF]">
            <Coffee className="w-10 h-10 text-amber-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-zinc-800">No Items Found</h3>
            <p className="text-xs text-[#656D5E] mt-1">
              Try searching with a different keyword or toggle off the veg filter.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const hasOptions =
              (item.variants && item.variants.length > 0) ||
              (item.addons && item.addons.length > 0);
            const inCartQty = getItemQuantityInCart(item.id);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3.5 border border-[#E3E7DF]/80 shadow-xs flex items-center justify-between gap-3 hover:border-[#D9F99D] transition-all"
              >
                {/* Details */}
                <div className="flex-1 min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 mb-1">
                    {/* Veg / Non-veg marker */}
                    <div
                      className={`w-3.5 h-3.5 border rounded-xs flex items-center justify-center p-0.5 ${
                        item.is_veg ? 'border-emerald-600' : 'border-rose-600'
                      }`}
                      title={item.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${
                          item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}
                      />
                    </div>

                    <h3 className="font-bold text-xs text-[#1A2E05] truncate">{item.name}</h3>
                  </div>

                  {item.description && (
                    <div className="text-[11px] text-[#656D5E] leading-snug">
                      {expandedDescIds[item.id] || item.description.length <= 55 ? (
                        <p>
                          {item.description}
                          {item.description.length > 55 && (
                            <button
                              type="button"
                              onClick={() => toggleDesc(item.id)}
                              className="ml-1 text-[#3F6212] font-bold hover:underline cursor-pointer"
                            >
                              View less
                            </button>
                          )}
                        </p>
                      ) : (
                        <p>
                          {item.description.slice(0, 55)}...
                          <button
                            type="button"
                            onClick={() => toggleDesc(item.id)}
                            className="ml-1 text-[#3F6212] font-bold hover:underline cursor-pointer"
                          >
                            View more
                          </button>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-black text-xs text-[#1A2E05] font-mono">
                      ₹{Number(item.base_price || 0).toFixed(2)}
                    </span>
                    {hasOptions && (
                      <span className="text-[10px] text-[#3F6212] bg-[#F7F8F5] px-1.5 py-0.2 rounded border border-[#E3E7DF] font-medium">
                        Customisable
                      </span>
                    )}
                  </div>
                </div>

                {/* Add / Quantity Button */}
                <div className="flex flex-col items-center shrink-0">
                  {inCartQty > 0 && !hasOptions ? (
                    <div className="flex items-center border border-amber-500 rounded-xl bg-[#F7F8F5] shadow-xs overflow-hidden">
                      <button
                        onClick={() => {
                          const ci = cartItems.find((c) => c.menuItem.id === item.id);
                          if (ci) updateCartQuantity(ci.cartId, -1);
                        }}
                        className="px-2.5 py-1.5 text-[#1A2E05] hover:bg-[#ECFCCB] transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-black text-[#1A2E05] font-mono">
                        {inCartQty}
                      </span>
                      <button
                        onClick={() => addToCartDirect(item)}
                        className="px-2.5 py-1.5 text-[#1A2E05] hover:bg-[#ECFCCB] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleItemClick(item)}
                      className="px-4 py-1.5 rounded-xl text-xs font-black text-[#3F6212] bg-[#F7F8F5] hover:bg-[#ECFCCB] border border-[#D9F99D] shadow-xs flex items-center gap-1 active:scale-95 transition-all"
                    >
                      <span>ADD</span>
                      <Plus className="w-3.5 h-3.5 text-[#3F6212]" />
                    </button>
                  )}

                  {inCartQty > 0 && hasOptions && (
                    <span className="text-[9px] text-zinc-400 mt-1 font-mono">
                      {inCartQty} in cart
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Bottom Cart Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 max-w-md mx-auto p-4 bg-gradient-to-t from-black/20 to-transparent pointer-events-none">
          <button
            onClick={() => setShowCartDrawer(true)}
            className="pointer-events-auto w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white rounded-2xl p-3.5 shadow-2xl flex items-center justify-between border border-amber-500/50 active:scale-98 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center font-black text-xs font-mono">
                {totalQuantity}
              </div>
              <div className="text-left">
                <span className="text-[10px] text-amber-100 uppercase tracking-wider block font-medium">
                  Table {table?.table_number} Order
                </span>
                <span className="text-sm font-black font-mono">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1.5 rounded-xl">
              <span>View Order</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: ITEM CUSTOMIZATION (VARIANTS & ADDONS)
      ========================================================================= */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
            <div className="p-4 border-b border-[#E3E7DF] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#1A2E05]">{customizingItem.name}</h3>
                <p className="text-xs text-[#656D5E] font-mono mt-0.5">
                  Base: ₹{Number(customizingItem.base_price || 0).toFixed(2)}
                </p>
              </div>
              <button
                onClick={() => setCustomizingItem(null)}
                className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {/* Variants */}
              {customizingItem.variants && customizingItem.variants.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2">
                    Select Size / Variant
                  </h4>
                  <div className="space-y-1.5">
                    {customizingItem.variants.map((v) => (
                      <label
                        key={v.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                          selectedVariant?.id === v.id
                            ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] ring-1 ring-amber-500/30'
                            : 'border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="item-variant"
                            checked={selectedVariant?.id === v.id}
                            onChange={() => setSelectedVariant(v)}
                            className="text-[#3F6212] focus:ring-amber-500"
                          />
                          <span className="text-xs font-semibold">{v.name}</span>
                        </div>
                        <span className="text-xs font-bold font-mono">₹{v.price.toFixed(2)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Addons */}
              {customizingItem.addons && customizingItem.addons.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2">
                    Custom Add-ons
                  </h4>
                  <div className="space-y-1.5">
                    {customizingItem.addons.map((a) => {
                      const isChecked = selectedAddons.some((sa) => sa.id === a.id);
                      return (
                        <label
                          key={a.id}
                          className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                            isChecked
                              ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] ring-1 ring-amber-500/30'
                              : 'border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-700'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedAddons([...selectedAddons, a]);
                                } else {
                                  setSelectedAddons(selectedAddons.filter((sa) => sa.id !== a.id));
                                }
                              }}
                              className="rounded text-[#3F6212] focus:ring-amber-500"
                            />
                            <span className="text-xs font-semibold">{a.name}</span>
                          </div>
                          <span className="text-xs font-bold font-mono">+₹{a.price.toFixed(2)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cooking note */}
              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">
                  Special Cooking Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="e.g. Less sugar, extra hot, no onions..."
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E7DF] focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-[#E3E7DF] bg-[#F7F8F5] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Total</span>
                <span className="text-base font-black text-[#1A2E05] font-mono">
                  ₹
                  {(
                    (selectedVariant?.price ?? customizingItem.base_price) +
                    selectedAddons.reduce((s, a) => s + a.price, 0)
                  ).toFixed(2)}
                </span>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmCustomization}
                className="bg-[#3F6212] hover:bg-[#365314] text-white font-bold px-6 py-2"
              >
                Add to Order
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: ORDER REVIEW & CHECKOUT DRAWER
      ========================================================================= */}
      {showCartDrawer && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-t-3xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
            {/* Header */}
            <div className="p-4 border-b border-[#E3E7DF] flex items-center justify-between">
              <div>
                <h3 className="font-black text-sm text-[#1A2E05]">Review Table Order</h3>
                <span className="text-xs text-[#3F6212] font-semibold bg-[#F7F8F5] px-2 py-0.5 rounded border border-[#E3E7DF]">
                  🍽️ Table {table?.table_number || 'Dine-In'}
                </span>
              </div>
              <button
                onClick={() => setShowCartDrawer(false)}
                className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cart Items List & Customer Form */}
            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {orderError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{orderError}</span>
                </div>
              )}

              {/* Items List */}
              <div className="bg-[#F7F8F5] rounded-2xl p-3 border border-[#E3E7DF]/80 divide-y divide-zinc-200/60">
                {cartItems.map((ci) => (
                  <div key={ci.cartId} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between">
                    <div className="pr-2">
                      <h4 className="font-bold text-xs text-[#1A2E05]">{ci.menuItem.name}</h4>
                      {ci.variant && (
                        <p className="text-[11px] text-[#3F6212]">Size: {ci.variant.name}</p>
                      )}
                      {ci.addons.length > 0 && (
                        <p className="text-[10px] text-[#656D5E]">
                          + {ci.addons.map((a) => a.name).join(', ')}
                        </p>
                      )}
                      {ci.notes && (
                        <p className="text-[10px] text-zinc-400 italic">Note: {ci.notes}</p>
                      )}
                      <span className="text-xs font-mono font-bold text-zinc-700 block mt-1">
                        ₹{ci.subtotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center border border-zinc-300 rounded-lg bg-white shadow-2xs overflow-hidden">
                      <button
                        onClick={() => updateCartQuantity(ci.cartId, -1)}
                        className="px-2 py-1 text-[#656D5E] hover:bg-zinc-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-bold font-mono">{ci.quantity}</span>
                      <button
                        onClick={() => updateCartQuantity(ci.cartId, 1)}
                        className="px-2 py-1 text-[#656D5E] hover:bg-zinc-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Customer Contact Inputs */}
              <div className="bg-[#F7F8F5] rounded-2xl p-3.5 border border-[#E3E7DF]/70 space-y-3">
                <span className="text-xs font-bold text-[#1A2E05] uppercase tracking-wider block">
                  Customer Details (For Bill & Updates)
                </span>

                <div>
                  <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E7DF] bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                    Mobile Number (WhatsApp Bill) *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E7DF] bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                    Special Table Request
                  </label>
                  <input
                    type="text"
                    value={cookingNotes}
                    onChange={(e) => setCookingNotes(e.target.value)}
                    placeholder="e.g. Bring water first, extra napkins"
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E7DF] bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              {/* Bill Breakdown */}
              <div className="p-3 bg-[#F7F8F5] rounded-xl space-y-1.5 text-xs">
                <div className="flex justify-between text-[#656D5E]">
                  <span>Subtotal:</span>
                  <span className="font-mono">₹{cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#656D5E]">
                  <span>GST ({taxRates}%):</span>
                  <span className="font-mono">₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#1A2E05] font-bold border-t border-[#E3E7DF] pt-1.5 text-sm">
                  <span>Grand Total:</span>
                  <span className="font-mono text-[#1A2E05]">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Place Order CTA */}
            <div className="p-4 border-t border-[#E3E7DF] bg-white">
              <Button
                variant="primary"
                size="sm"
                onClick={handlePlaceOrder}
                disabled={isSubmitting}
                className="w-full py-3.5 h-auto text-sm font-black bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Sending to Kitchen...</span>
                ) : (
                  <>
                    <span>Confirm & Place Order (₹{grandTotal.toFixed(2)})</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
