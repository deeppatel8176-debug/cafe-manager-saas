'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Check,
  Edit2,
  RefreshCw,
  Sparkles,
  Users,
  Building2,
  TrendingUp,
  X,
  AlertCircle,
  Plus,
  Trash2,
  Percent,
} from 'lucide-react';
import { SaaSPlan } from '@/types/saas';
import { getPricingPlans, updatePricingPlan, getFreeTrialSetting, toggleFreeTrialSetting } from '../actions';

export default function AdminPricingPage() {
  const [plans, setPlans] = useState<SaaSPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<SaaSPlan | null>(null);
  const [editingFeatures, setEditingFeatures] = useState<string[]>([]);
  const [newFeatureText, setNewFeatureText] = useState('');
  
  // Real-time reactive price & discount state
  const [modalMonthly, setModalMonthly] = useState<number>(0);
  const [modalDiscount, setModalDiscount] = useState<number>(20);
  const [modalYearly, setModalYearly] = useState<number>(0);
  const [modalMaxOutlets, setModalMaxOutlets] = useState<number>(1);
  const [modalMaxTables, setModalMaxTables] = useState<number>(10);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState<boolean>(true);
  const [togglingTrial, setTogglingTrial] = useState<boolean>(false);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const [data, trialState] = await Promise.all([
        getPricingPlans(),
        getFreeTrialSetting(),
      ]);
      setPlans(data || []);
      setFreeTrialEnabled(trialState);
    } catch (err) {
      console.error('Failed to load plans:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFreeTrial = async () => {
    setTogglingTrial(true);
    const next = !freeTrialEnabled;
    const res = await toggleFreeTrialSetting(next);
    if (res?.success) {
      setFreeTrialEnabled(next);
    }
    setTogglingTrial(false);
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const openEditModal = (plan: SaaSPlan) => {
    const m = Number(plan.monthly_price) || 0;
    const y = Number(plan.yearly_price) || 0;
    const initialDiscount = m > 0 && y > 0 && y < m ? Math.round(((m - y) / m) * 100) : 20;

    setEditingPlan(plan);
    setEditingFeatures([...(plan.features || [])]);
    setNewFeatureText('');
    setSaveError(null);

    setModalMonthly(m);
    setModalDiscount(initialDiscount);
    setModalYearly(y || Math.round(m * (1 - initialDiscount / 100)));
    setModalMaxOutlets(Number(plan.max_outlets) || 1);
    setModalMaxTables(plan.max_tables !== undefined && plan.max_tables !== null ? Number(plan.max_tables) : plan.id === 'starter' ? 10 : 0);
  };

  // Real-time handlers
  const handleMonthlyChange = (newVal: number) => {
    const m = Math.max(0, newVal);
    setModalMonthly(m);
    setModalYearly(Math.round(m * (1 - modalDiscount / 100)));
  };

  const handleDiscountChange = (newDiscount: number) => {
    const d = Math.max(0, Math.min(100, newDiscount));
    setModalDiscount(d);
    setModalYearly(Math.round(modalMonthly * (1 - d / 100)));
  };

  const handleYearlyChange = (newYearly: number) => {
    const y = Math.max(0, newYearly);
    setModalYearly(y);
    if (modalMonthly > 0 && y <= modalMonthly) {
      setModalDiscount(Math.round(((modalMonthly - y) / modalMonthly) * 100));
    }
  };

  const handleAddFeature = () => {
    if (!newFeatureText.trim()) return;
    setEditingFeatures([...editingFeatures, newFeatureText.trim()]);
    setNewFeatureText('');
  };

  const handleRemoveFeature = (index: number) => {
    setEditingFeatures(editingFeatures.filter((_, i) => i !== index));
  };

  const handleSavePlan = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingPlan) return;
    setIsSaving(true);
    setSaveError(null);

    const formData = new FormData(e.currentTarget);
    const updated = {
      name: (formData.get('name') as string).trim(),
      badge: (formData.get('badge') as string).trim(),
      description: (formData.get('description') as string).trim(),
      monthly_price: modalMonthly,
      yearly_price: modalYearly,
      max_outlets: modalMaxOutlets,
      max_tables: modalMaxTables,
      is_popular: formData.get('is_popular') === 'on',
      is_active: formData.get('is_active') === 'on',
      features: editingFeatures,
    };

    const res = await updatePricingPlan(editingPlan.id, updated);
    if (res?.error) {
      setSaveError(res.error);
      setIsSaving(false);
    } else {
      await fetchPlans();
      setIsSaving(false);
      setEditingPlan(null);
    }
  };

  const totalMrr = plans.reduce((acc, p) => acc + (p.monthly_price * (p.subscriber_count || 0)), 0);
  const totalSubscribers = plans.reduce((acc, p) => acc + (p.subscriber_count || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">Pricing & Subscription Plans</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">
            Manage SaaS pricing tiers, yearly discount rates, and packages. Changes reflect dynamically on the Landing Page!
          </p>
        </div>

        <button
          onClick={fetchPlans}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold transition-colors disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Plans</span>
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white border border-[#E3E7DF] rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Active Plans</span>
            <CreditCard className="w-4 h-4 text-[#3F6212]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#1A2E05]">{plans.filter((p) => p.is_active).length}</span>
            <span className="text-xs text-[#656D5E] ml-1.5">published tiers</span>
          </div>
        </div>

        <div className="p-4 bg-white border border-[#E3E7DF] rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Total Subscribers</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-700">{totalSubscribers}</span>
            <span className="text-xs text-[#656D5E] ml-1.5">cafes subscribed</span>
          </div>
        </div>

        <div className="p-4 bg-white border border-[#E3E7DF] rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-[#656D5E]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#656D5E]">Subscription MRR</span>
            <TrendingUp className="w-4 h-4 text-[#3F6212]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#1A2E05]">₹{totalMrr.toLocaleString('en-IN')}</span>
            <span className="text-xs text-[#656D5E] ml-1.5">/ month</span>
          </div>
        </div>
      </div>

      {/* 14-Day Free Trial Global Toggle */}
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
          freeTrialEnabled
            ? 'bg-emerald-50/60 border-emerald-200'
            : 'bg-rose-50/60 border-rose-200'
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${freeTrialEnabled ? 'text-emerald-700' : 'text-rose-700'}`} />
            <h3 className="text-sm font-extrabold text-[#1A2E05]">
              7-Day Free Trial Mode: {freeTrialEnabled ? 'ON (Active)' : 'OFF (Direct Razorpay)'}
            </h3>
          </div>
          <p className="text-xs text-[#656D5E] mt-1">
            {freeTrialEnabled
              ? 'Landing Page users can sign up with a 7-day free trial without paying upfront.'
              : 'Landing Page plan buttons will directly open Razorpay Payment Gateway first, then proceed to registration.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleFreeTrial}
          disabled={togglingTrial}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-xs ${
            freeTrialEnabled
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-[#3F6212] hover:bg-[#631c22] text-white'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              freeTrialEnabled ? 'bg-white animate-pulse' : 'bg-rose-200'
            }`}
          />
          {togglingTrial
            ? 'Updating...'
            : freeTrialEnabled
            ? '7-Day Trial: ON (Click to Turn OFF)'
            : '7-Day Trial: OFF (Click to Turn ON)'}
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {loading ? (
          <div className="col-span-3 py-16 text-center text-zinc-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#3F6212] mb-2" />
            <p className="text-xs">Loading plans from cloud database...</p>
          </div>
        ) : plans.length === 0 ? (
          <div className="col-span-3 py-16 text-center text-zinc-400">
            <p className="text-sm">No plans configured yet.</p>
          </div>
        ) : (
          plans.map((plan) => {
            const discountPct = plan.monthly_price > 0 && plan.yearly_price < plan.monthly_price
              ? Math.round(((plan.monthly_price - plan.yearly_price) / plan.monthly_price) * 100)
              : 0;

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 bg-white border flex flex-col justify-between shadow-xs transition-all relative ${
                  plan.is_popular
                    ? 'border-2 border-[#3F6212] shadow-md shadow-amber-950/10'
                    : 'border-[#E3E7DF]'
                }`}
              >
                {plan.is_popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#3F6212] text-white text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full shadow-2xs">
                    {plan.badge || 'Popular'}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-lg text-[#1A2E05]">{plan.name}</h3>
                      <p className="text-xs text-[#656D5E] mt-0.5">{plan.description}</p>
                    </div>
                    <button
                      onClick={() => openEditModal(plan)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-[#3F6212] hover:bg-[#F7F8F5] transition-colors shrink-0"
                      title="Edit Plan Pricing"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Price Display */}
                  <div className="bg-[#F7F8F5] border border-[#E3E7DF]/70 p-3.5 rounded-2xl">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-[#1A2E05]">₹{plan.monthly_price}</span>
                      <span className="text-xs font-semibold text-[#656D5E]">/ month</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#656D5E] mt-1.5">
                      <span>
                        Yearly: <b className="text-[#1A2E05]">₹{plan.yearly_price}/mo</b> (₹{plan.yearly_price * 12}/yr)
                      </span>
                      {discountPct > 0 && (
                        <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                          Save {discountPct}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Plan Metrics */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                    <div className="p-2 bg-[#F7F8F5] rounded-xl border border-[#E3E7DF]">
                      <span className="text-[#656D5E] block">Subscribers</span>
                      <span className="font-bold text-[#1A2E05] text-xs">{plan.subscriber_count || 0} Cafes</span>
                    </div>
                    <div className="p-2 bg-[#F7F8F5] rounded-xl border border-[#E3E7DF]">
                      <span className="text-[#656D5E] block">Outlets</span>
                      <span className="font-bold text-[#3F6212] text-xs">{plan.max_outlets || 1} {(plan.max_outlets || 1) > 1 ? 'Logins' : 'Outlet'}</span>
                    </div>
                    <div className="p-2 bg-[#F7F8F5] rounded-xl border border-[#E3E7DF]">
                      <span className="text-[#656D5E] block">Status</span>
                      <span className={`font-bold text-xs ${plan.is_active ? 'text-emerald-700' : 'text-zinc-400'}`}>
                        {plan.is_active ? 'Active' : 'Archived'}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="space-y-2 pt-2 border-t border-[#E3E7DF]">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                      Feature Inclusions
                    </span>
                    {(plan.features || []).map((feat, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-zinc-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    onClick={() => openEditModal(plan)}
                    className="w-full py-2.5 rounded-xl border border-zinc-300 hover:border-[#BEF264] text-zinc-800 hover:text-[#1A2E05] font-bold text-xs transition-colors shadow-2xs flex items-center justify-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Configure Tier & Pricing</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* EDIT PLAN MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs animate-in fade-in overflow-y-auto">
          <form
            onSubmit={handleSavePlan}
            className="bg-white rounded-3xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-[#E3E7DF] my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E3E7DF]">
              <div>
                <h3 className="font-bold text-base text-[#1A2E05]">Configure {editingPlan.name}</h3>
                <p className="text-[11px] text-[#656D5E]">Updating Monthly Price or Discount auto-calculates the yearly plan.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="text-zinc-400 hover:text-[#656D5E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {saveError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="space-y-4 text-xs max-h-[60vh] overflow-y-auto pr-1">
              {/* Plan Name */}
              <div>
                <label className="font-bold text-zinc-700 block mb-1">Plan Display Name *</label>
                <input
                  type="text"
                  name="name"
                  defaultValue={editingPlan.name}
                  required
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                />
              </div>

              {/* 3-Column Automatic Pricing & Discount Grid */}
              <div className="p-3.5 bg-[#F7F8F5] border border-[#E3E7DF] rounded-2xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Monthly Price */}
                  <div>
                    <label className="font-bold text-zinc-800 block mb-1">Monthly Price (₹) *</label>
                    <input
                      type="number"
                      name="monthly_price"
                      value={modalMonthly}
                      onChange={(e) => handleMonthlyChange(Number(e.target.value) || 0)}
                      required
                      min="0"
                      className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-[#1A2E05] font-bold focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                    />
                  </div>

                  {/* Yearly Discount % */}
                  <div>
                    <label className="font-bold text-[#1A2E05] block mb-1">
                      Yearly Discount (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={modalDiscount}
                        onChange={(e) => handleDiscountChange(Number(e.target.value) || 0)}
                        min="0"
                        max="100"
                        className="w-full pl-3 pr-7 py-2 border border-[#BEF264] bg-white rounded-xl text-[#1A2E05] font-black focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#3F6212]">%</span>
                    </div>
                  </div>

                  {/* Calculated Yearly Rate / Mo */}
                  <div>
                    <label className="font-bold text-emerald-900 block mb-1">Yearly Rate / Mo (₹) *</label>
                    <input
                      type="number"
                      name="yearly_price"
                      value={modalYearly}
                      onChange={(e) => handleYearlyChange(Number(e.target.value) || 0)}
                      required
                      min="0"
                      className="w-full px-3 py-2 bg-emerald-50/80 border border-emerald-300 rounded-xl text-emerald-950 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                  </div>
                </div>

                {/* Quick Presets & Real-time Live Savings Summary */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E3E7DF]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#656D5E]">Presets:</span>
                    {[10, 15, 20, 25, 30].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleDiscountChange(pct)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                          modalDiscount === pct
                            ? 'bg-amber-800 text-white shadow-2xs'
                            : 'bg-white border border-[#E3E7DF] text-[#1A2E05] hover:bg-[#ECFCCB]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <div className="text-[11px] text-[#656D5E]">
                    Billed: <b className="text-[#1A2E05]">₹{(modalYearly * 12).toLocaleString('en-IN')}/yr</b>
                    <span className="text-emerald-700 font-bold ml-1.5">
                      (Saves ₹{Math.max(0, (modalMonthly * 12) - (modalYearly * 12)).toLocaleString('en-IN')}/yr)
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">Badge Pill (optional)</label>
                  <input
                    type="text"
                    name="badge"
                    defaultValue={editingPlan.badge}
                    placeholder="e.g. Most Popular"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">Max Outlet Logins *</label>
                  <input
                    type="number"
                    name="max_outlets"
                    min="1"
                    max="50"
                    value={modalMaxOutlets}
                    onChange={(e) => setModalMaxOutlets(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl text-[#1A2E05] font-bold focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">Max Tables (0 = Unlim.)</label>
                  <input
                    type="number"
                    name="max_tables"
                    min="0"
                    max="500"
                    value={modalMaxTables}
                    onChange={(e) => setModalMaxTables(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl text-[#1A2E05] font-bold focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">Short Description</label>
                <textarea
                  name="description"
                  defaultValue={editingPlan.description}
                  rows={2}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                />
              </div>

              {/* Dynamic Features List */}
              <div className="pt-2 border-t border-[#E3E7DF] space-y-2">
                <label className="font-bold text-zinc-800 block">Features Included in this Plan</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {editingFeatures.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-[#F7F8F5] border border-[#E3E7DF] rounded-xl">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="flex-1 text-xs text-zinc-800">{feat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(idx)}
                        className="text-zinc-400 hover:text-red-600 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new feature input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    placeholder="Add feature e.g. Contactless QR Standees..."
                    className="flex-1 px-3 py-1.5 border border-zinc-300 rounded-xl text-xs text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/50"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-1.5 bg-[#ECFCCB] hover:bg-[#D9F99D] text-[#1A2E05] font-bold text-xs rounded-xl flex items-center gap-1 transition-colors shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-6 border-t border-[#E3E7DF]">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-zinc-800">
                  <input
                    type="checkbox"
                    name="is_popular"
                    defaultChecked={editingPlan.is_popular}
                    className="w-4 h-4 text-[#3F6212] rounded"
                  />
                  <span>Highlight as Most Popular</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-semibold text-zinc-800">
                  <input
                    type="checkbox"
                    name="is_active"
                    defaultChecked={editingPlan.is_active}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Active (Visible on Landing Page)</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E3E7DF]">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 rounded-xl border border-[#E3E7DF] text-zinc-700 font-bold text-xs hover:bg-[#F7F8F5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl bg-[#3F6212] hover:bg-[#631D23] text-white font-bold text-xs shadow-sm disabled:opacity-50"
              >
                {isSaving ? 'Saving Changes...' : 'Save & Publish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
