'use client';

import React, { useState } from 'react';
import {
  Store,
  Receipt,
  Printer,
  Shield,
  Save,
  CheckCircle2,
  Clock,
  IndianRupee,
  Smartphone,
  Mail,
  MapPin,
  Building2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';

export default function SettingsPage() {
  const { settings, updateSettings } = useCafeStore();
  const { allStaff } = useAuthStore();
  const [formData, setFormData] = useState({ ...settings });
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'cafe' | 'billing' | 'pos' | 'staff'>('cafe');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-3 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-zinc-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Application Settings</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Manage your cafe branding, legal GST credentials, billing rules, and staff accounts
          </p>
        </div>
        {saved && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-semibold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Settings updated successfully
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2 overflow-x-auto">
        {[
          { key: 'cafe', label: 'Cafe Profile & Branding', icon: Store },
          { key: 'billing', label: 'GST & Invoice Config', icon: Receipt },
          { key: 'pos', label: 'POS & Thermal Printer', icon: Printer },
          { key: 'staff', label: 'Staff & Role Management', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === tab.key
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* TAB 1: CAFE PROFILE */}
        {activeTab === 'cafe' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-amber-200/60">
              <CardHeader>
                <CardTitle>Cafe Identity & Legal Information</CardTitle>
                <CardDescription>
                  This information will be printed on all GST tax invoices and KOT receipts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Cafe / Restaurant Trade Name *
                    </label>
                    <Input
                      value={formData.cafe_name}
                      onChange={(e) => setFormData({ ...formData, cafe_name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Legal Entity Registered Name
                    </label>
                    <Input
                      value={formData.legal_entity_name || ''}
                      onChange={(e) => setFormData({ ...formData, legal_entity_name: e.target.value })}
                      placeholder="e.g. Artisan Hospitality LLP"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      GSTIN (15-digit GST Number) *
                    </label>
                    <Input
                      value={formData.gstin}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                      placeholder="e.g. 27AABCT3518Q1ZV"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      FSSAI Food License Number
                    </label>
                    <Input
                      value={formData.fssai_lic_no || ''}
                      onChange={(e) => setFormData({ ...formData, fssai_lic_no: e.target.value })}
                      placeholder="e.g. 11521018000452"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Official Phone / WhatsApp *
                    </label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Official Support Email
                    </label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Store Address (Printable on Invoices) *
                  </label>
                  <textarea
                    rows={3}
                    className="w-full text-xs rounded-lg border border-zinc-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tagline or Slogan
                  </label>
                  <Input
                    value={formData.tagline || ''}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    placeholder="e.g. Specialty Coffee, Fresh Sourdough & Comfort Food"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: BILLING & GST */}
        {activeTab === 'billing' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-amber-200/60">
              <CardHeader>
                <CardTitle>GST Rates & Tax Breakdown Rules</CardTitle>
                <CardDescription>
                  Indian Cafe standard GST is 5% total (2.5% Central GST + 2.5% State GST)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      CGST Rate (%) *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.default_cgst_rate}
                      onChange={(e) =>
                        setFormData({ ...formData, default_cgst_rate: parseFloat(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      SGST Rate (%) *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.default_sgst_rate}
                      onChange={(e) =>
                        setFormData({ ...formData, default_sgst_rate: parseFloat(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Total Default GST Rate
                    </label>
                    <div className="h-10 px-3 bg-zinc-100 rounded-lg border border-zinc-200 flex items-center text-xs font-bold text-zinc-800">
                      {(formData.default_cgst_rate + formData.default_sgst_rate).toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Invoice Prefix
                    </label>
                    <Input
                      value={formData.invoice_prefix}
                      onChange={(e) => setFormData({ ...formData, invoice_prefix: e.target.value })}
                      placeholder="e.g. ART-"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      KOT Prefix
                    </label>
                    <Input
                      value={formData.kot_prefix}
                      onChange={(e) => setFormData({ ...formData, kot_prefix: e.target.value })}
                      placeholder="e.g. KOT-"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Invoice Footer Greeting / Return Policy
                  </label>
                  <textarea
                    rows={2}
                    className="w-full text-xs rounded-lg border border-zinc-200 p-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    value={formData.invoice_footer_message}
                    onChange={(e) => setFormData({ ...formData, invoice_footer_message: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="roundoff"
                    checked={formData.enable_round_off}
                    onChange={(e) => setFormData({ ...formData, enable_round_off: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded border-zinc-300"
                  />
                  <label htmlFor="roundoff" className="text-xs font-medium text-zinc-800 cursor-pointer">
                    Enable automatic Indian Rupee rounding off (e.g. ₹512.40 → ₹512.00)
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: POS & PRINTER */}
        {activeTab === 'pos' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-amber-200/60">
              <CardHeader>
                <CardTitle>Thermal Printer & POS Terminal Experience</CardTitle>
                <CardDescription>
                  Configure receipt roll widths and automated inventory consumption
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Thermal Printer Roll Size
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 p-3 rounded-lg border border-zinc-200 cursor-pointer hover:bg-zinc-50">
                      <input
                        type="radio"
                        name="paper_width"
                        checked={formData.thermal_printer_paper_width === 80}
                        onChange={() => setFormData({ ...formData, thermal_printer_paper_width: 80 })}
                        className="text-amber-600"
                      />
                      <span>80mm Thermal Receipt (Standard Petpooja / Epson)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 p-3 rounded-lg border border-zinc-200 cursor-pointer hover:bg-zinc-50">
                      <input
                        type="radio"
                        name="paper_width"
                        checked={formData.thermal_printer_paper_width === 58}
                        onChange={() => setFormData({ ...formData, thermal_printer_paper_width: 58 })}
                        className="text-amber-600"
                      />
                      <span>58mm Compact Receipt (Bluetooth Mobile Printers)</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="auto_inv"
                    checked={formData.enable_auto_inventory_deduction}
                    onChange={(e) =>
                      setFormData({ ...formData, enable_auto_inventory_deduction: e.target.checked })
                    }
                    className="w-4 h-4 text-amber-600 rounded border-zinc-300"
                  />
                  <label htmlFor="auto_inv" className="text-xs font-medium text-zinc-800 cursor-pointer">
                    Enable automatic ingredient stock deduction based on recipe Bill of Materials (BOM)
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: STAFF & ROLES */}
        {activeTab === 'staff' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-amber-200/60">
              <CardHeader>
                <CardTitle>Staff Accounts & POS PIN Codes</CardTitle>
                <CardDescription>
                  Cashiers and kitchen chefs can use their 4-digit PIN for swift shift handovers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {allStaff.map((staff) => (
                    <div
                      key={staff.id}
                      className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-xs text-zinc-900">{staff.full_name}</p>
                          <Badge variant="outline" className="capitalize text-[10px]">
                            {staff.role.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {staff.email} • Phone: {staff.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs px-2 py-1 bg-amber-100 text-amber-900 rounded font-semibold">
                          PIN: {staff.pin_code || 'None'}
                        </span>
                        <Badge variant={staff.is_active ? 'success' : 'destructive'} className="text-[10px]">
                          {staff.is_active ? 'Active' : 'Disabled'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
          <Button type="submit" variant="primary" size="md">
            <Save className="w-4 h-4 mr-1.5" />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

