'use client';

import React, { useState, useEffect } from 'react';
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
  ChefHat,
  Zap,
  Upload,
  RotateCcw,
  UserPlus,
  Trash2,
  KeyRound,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCafeStore } from '@/lib/store/cafe-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { printThermalDocument } from '@/lib/thermal-printer';

export default function SettingsPage() {
  const { settings, updateSettings } = useCafeStore();
  const { allStaff, currentProfile, tenant, fetchCurrentSession } = useAuthStore();
  const [staffList, setStaffList] = useState(allStaff);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffSuccess, setStaffSuccess] = useState<string | null>(null);
  const [newStaff, setNewStaff] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    pin_code: '',
    role: 'waiter' as 'waiter' | 'cashier' | 'kitchen_staff' | 'manager',
  });
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [resetPwdId, setResetPwdId] = useState<string | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState({
    ...settings,
    enable_dual_kot_printer: settings.enable_dual_kot_printer ?? true,
    cashier_printer_name: settings.cashier_printer_name || 'Cashier Thermal Printer',
    cashier_printer_paper_width: settings.cashier_printer_paper_width || settings.thermal_printer_paper_width || 80,
    print_counter_copy: settings.print_counter_copy ?? true,
    kitchen_printer_name: settings.kitchen_printer_name || 'Kitchen KOT Printer',
    kitchen_printer_paper_width: settings.kitchen_printer_paper_width || settings.thermal_printer_paper_width || 80,
    print_kitchen_copy: settings.print_kitchen_copy ?? true,
    auto_print_kot: settings.auto_print_kot ?? false,
  });
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'cafe' | 'billing' | 'pos' | 'staff'>('cafe');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'staff' || tabParam === 'billing' || tabParam === 'pos' || tabParam === 'cafe') {
        setActiveTab(tabParam);
      }
    }
  }, []);

  useEffect(() => {
    if (!staffSuccess && !staffError) return;
    const t = setTimeout(() => {
      setStaffSuccess(null);
      setStaffError(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [staffSuccess, staffError]);

  const staffPlan = (tenant?.plan || 'starter').toLowerCase();
  const waiterLimitNum = staffPlan === 'enterprise' ? Infinity : staffPlan === 'pro' ? 5 : 2;
  const waiterCount = staffList.filter((s) => s.role === 'waiter').length;
  const cashierCount = staffList.filter((s) => s.role === 'cashier').length;
  const kitchenCount = staffList.filter((s) => s.role === 'kitchen_staff').length;
  const managerCount = staffList.filter((s) => s.role === 'manager').length;

  const availableStaffRoles = [
    ...(waiterCount < waiterLimitNum
      ? [{ value: 'waiter' as const, label: 'Waiter (POS Order Only — All Other Pages Hidden)' }]
      : []),
    ...(cashierCount < 1
      ? [{ value: 'cashier' as const, label: 'Cashier (POS, Orders, Tables, CRM)' }]
      : []),
    ...(kitchenCount < 1
      ? [{ value: 'kitchen_staff' as const, label: 'Kitchen Chef (KDS Only)' }]
      : []),
    ...(managerCount < 1
      ? [{ value: 'manager' as const, label: 'Store Manager (Full Access)' }]
      : []),
  ];

  useEffect(() => {
    if (availableStaffRoles.length > 0 && !availableStaffRoles.some((r) => r.value === newStaff.role)) {
      setNewStaff((prev) => ({ ...prev, role: availableStaffRoles[0].value }));
    }
  }, [waiterCount, cashierCount, kitchenCount, managerCount, staffPlan]);

  const loadStaffList = async () => {
    setStaffLoading(true);
    setStaffError(null);
    try {
      const res = await fetch('/api/staff');
      const data = await res.json();
      if (res.ok && Array.isArray(data.staff)) {
        setStaffList(data.staff);
      } else {
        setStaffError(data.error || 'Failed to load staff accounts');
      }
    } catch {
      setStaffError('Network error loading staff accounts');
    } finally {
      setStaffLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'staff') {
      loadStaffList();
    }
  }, [activeTab]);

  const handleCreateStaff = async () => {
    setStaffError(null);
    setStaffSuccess(null);
    setCreatingStaff(true);
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStaff),
      });
      const data = await res.json();
      if (!res.ok) {
        setStaffError(data.error || 'Could not create staff login');
      } else {
        setStaffSuccess(`Created ${data.staff.role.replace('_', ' ')} login for ${data.staff.full_name}`);
        setNewStaff({ full_name: '', email: '', phone: '', password: '', pin_code: '', role: 'waiter' });
        await loadStaffList();
        await fetchCurrentSession();
      }
    } catch {
      setStaffError('Network error while creating staff');
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleUpdateStaff = async (id: string, patch: Record<string, any>) => {
    setStaffError(null);
    setStaffSuccess(null);
    try {
      const res = await fetch('/api/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStaffError(data.error || 'Failed to update staff');
      } else {
        setStaffSuccess('Staff login updated');
        setResetPwdId(null);
        setResetPwdValue('');
        await loadStaffList();
      }
    } catch {
      setStaffError('Network error while updating staff');
    }
  };

  const handleDeleteStaff = async (id: string, name: string) => {
    if (!confirm(`Remove login access for ${name}?`)) return;
    setStaffError(null);
    setStaffSuccess(null);
    try {
      const res = await fetch(`/api/staff?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setStaffError(data.error || 'Failed to delete staff');
      } else {
        setStaffSuccess(`Removed ${name}`);
        await loadStaffList();
      }
    } catch {
      setStaffError('Network error while removing staff');
    }
  };

  const handleChangeOwnPassword = async () => {
    setPwdMsg(null);
    if (!pwdForm.new_password || pwdForm.new_password.length < 6) {
      setPwdMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      setPwdMsg({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }
    setPwdLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pwdForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdMsg({ type: 'error', text: data.error || 'Could not update password.' });
      } else {
        setPwdMsg({ type: 'success', text: data.message || 'Password updated successfully!' });
        setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
        await fetchCurrentSession();
      }
    } catch {
      setPwdMsg({ type: 'error', text: 'Network error while updating password.' });
    } finally {
      setPwdLoading(false);
    }
  };

  React.useEffect(() => {
    if (settings && settings.cafe_name) {
      setFormData((prev) => ({
        ...prev,
        ...settings,
        default_cgst_rate: Number(settings.default_cgst_rate ?? 2.5),
        default_sgst_rate: Number(settings.default_sgst_rate ?? 2.5),
        thermal_printer_paper_width: Number(settings.thermal_printer_paper_width ?? 80),
      }));
    }
  }, [settings]);

  const handleTestPrint = (type: 'cashier' | 'kitchen') => {
    const width =
      type === 'cashier'
        ? formData.cashier_printer_paper_width || 80
        : formData.kitchen_printer_paper_width || 80;

    const title = type === 'cashier' ? 'TEST - CASHIER PRINTER' : 'TEST - KITCHEN KOT PRINTER';
    const content =
      type === 'cashier'
        ? `
      <div style="text-align: center; font-weight: bold; font-size: 14px;">${formData.cafe_name || 'CAFESYNC MANAGER'}</div>
      <div style="text-align: center; font-size: 11px; margin-top: 2px;">*** CASHIER PRINTER TEST ***</div>
      <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
      <div style="display: flex; justify-content: space-between; font-size: 11px;">
        <span>Station:</span><b>Cashier Counter</b>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11px;">
        <span>Device Name:</span><span>${formData.cashier_printer_name || 'Cashier Thermal Printer'}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11px;">
        <span>Roll Width:</span><span>${width}mm Thermal</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11px;">
        <span>Test Time:</span><span>${new Date().toLocaleTimeString('en-IN')}</span>
      </div>
      <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
      <div style="text-align: center; font-weight: bold; font-size: 13px; margin: 8px 0; border: 1px solid #000; padding: 4px;">
        ✓ CASHIER PRINTER OK
      </div>
      <div style="text-align: center; font-size: 10px; color: #333;">Customer Invoices & Counter KOT Ready</div>
    `
        : `
      <div style="text-align: center; font-weight: 900; font-size: 16px;">*** KITCHEN KOT TEST ***</div>
      <div style="text-align: center; font-size: 11px; margin-top: 2px;">${formData.cafe_name || 'PIE CAFE'} - KITCHEN LINE</div>
      <div style="border-top: 2px dashed #000; margin: 6px 0;"></div>
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Station:</span><b>Kitchen Line 1</b>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Device:</span><span>${formData.kitchen_printer_name || 'Kitchen KOT Printer'}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Roll Width:</span><span>${width}mm Thermal</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Test Time:</span><span>${new Date().toLocaleTimeString('en-IN')}</span>
      </div>
      <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
      <div style="font-weight: bold; font-size: 13px; margin: 4px 0;">SAMPLE ORDER:</div>
      <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px;">
        <span>2x Cappuccino Special</span><span>x2</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px;">
        <span>1x Paneer Tikka Panini</span><span>x1</span>
      </div>
      <div style="font-style: italic; font-size: 11px; margin-top: 4px;">** Note: Extra crispy, less sugar</div>
      <div style="border-top: 2px dashed #000; margin: 6px 0;"></div>
      <div style="text-align: center; font-weight: 900; font-size: 14px; margin: 8px 0; border: 2px solid #000; padding: 4px;">
        ✓ KITCHEN PRINTER READY
      </div>
    `;

    printThermalDocument({
      html: content,
      title,
      rollWidthMm: width,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      alert('Only PNG, JPEG, WebP, or SVG images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Logo file must be smaller than 2MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png', 0.9);
        setFormData((prev) => ({ ...prev, logo_url: dataUrl }));
        updateSettings({ logo_url: dataUrl });
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setFormData((prev) => ({ ...prev, logo_url: '' }));
    updateSettings({ logo_url: '' });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-3 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-2 border-b border-[#E3E7DF]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A2E05]">Application Settings</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">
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
      <div className="flex items-center gap-2 border-b border-[#E3E7DF] pb-2 overflow-x-auto">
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
              className={`shrink-0 whitespace-nowrap flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === tab.key
                  ? 'bg-[#3F6212] text-white shadow-sm'
                  : 'text-[#656D5E] hover:text-[#1A2E05] hover:bg-zinc-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* TAB 1: CAFE PROFILE */}
        {activeTab === 'cafe' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-[#E3E7DF]">
              <CardHeader>
                <CardTitle>Cafe Identity & Legal Information</CardTitle>
                <CardDescription>
                  This information will be printed on all GST tax invoices and KOT receipts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Custom Cafe Logo Upload */}
                <div className="p-4 rounded-2xl bg-[#FFF8EC] border border-[#E3E7DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-white border-2 border-[#D9F99D] overflow-hidden shadow-sm shrink-0 flex items-center justify-center">
                      <img
                        src={formData.logo_url || '/logo.png'}
                        alt="Cafe Logo"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1A2E05]">Your Cafe Brand Logo</p>
                      <p className="text-[11px] text-[#656D5E] mt-0.5">
                        Shown on Sidebar, QR Digital Menu, Standees &amp; Printed GST Bills.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {staffPlan === 'pro' || staffPlan === 'enterprise' ? (
                      <>
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3F6212] hover:bg-[#365314] text-white text-xs font-bold shadow-xs transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Logo</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                        {formData.logo_url && (
                          <button
                            type="button"
                            onClick={handleResetLogo}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E3E7DF] bg-white hover:bg-[#FFF8EC] text-zinc-700 text-xs font-semibold cursor-pointer"
                            title="Reset to default logo"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <a
                        href="/subscription"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECFCCB] border border-[#D9F99D] text-[#3F6212] text-xs font-bold hover:bg-[#D9F99D]/60 transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Pro Plan Only</span>
                      </a>
                    )}
                  </div>
                </div>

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
                    <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                      <span>GSTIN (15-digit GST Number)</span>
                      <span className="text-rose-600 font-bold">*</span>
                      {!formData.gstin?.trim() && (
                        <span className="ml-1 text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                          Remaining
                        </span>
                      )}
                    </label>
                    <Input
                      value={formData.gstin}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                      placeholder="e.g. 27AABCT3518Q1ZV"
                      className={!formData.gstin?.trim() ? 'border-rose-400 bg-rose-50/40 focus-visible:ring-rose-400' : ''}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                      <span>FSSAI Food License Number</span>
                      <span className="text-rose-600 font-bold">*</span>
                      {!formData.fssai_lic_no?.trim() && (
                        <span className="ml-1 text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                          Remaining
                        </span>
                      )}
                    </label>
                    <Input
                      value={formData.fssai_lic_no || ''}
                      onChange={(e) => setFormData({ ...formData, fssai_lic_no: e.target.value })}
                      placeholder="e.g. 11521018000452"
                      className={!formData.fssai_lic_no?.trim() ? 'border-rose-400 bg-rose-50/40 focus-visible:ring-rose-400' : ''}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                      <span>Official Phone / WhatsApp</span>
                      <span className="text-rose-600 font-bold">*</span>
                      {!formData.phone?.trim() && (
                        <span className="ml-1 text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                          Remaining
                        </span>
                      )}
                    </label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className={!formData.phone?.trim() ? 'border-rose-400 bg-rose-50/40 focus-visible:ring-rose-400' : ''}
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
                  <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                    <span>Store Address (Printable on Invoices)</span>
                    <span className="text-rose-600 font-bold">*</span>
                    {!formData.address?.trim() && (
                      <span className="ml-1 text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                        Remaining
                      </span>
                    )}
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter full cafe street address, city, state & pincode"
                    className={`w-full text-xs rounded-lg border p-2.5 focus:outline-none focus:ring-2 ${
                      !formData.address?.trim()
                        ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-400'
                        : 'border-[#E3E7DF] focus:ring-[#3F6212]'
                    }`}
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

            {/* Change Account Password */}
            <Card className={currentProfile?.has_password === false ? 'border-rose-300 bg-rose-50/20' : 'border-[#E3E7DF]'}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <KeyRound className={`w-4 h-4 ${currentProfile?.has_password === false ? 'text-rose-600' : 'text-[#3F6212]'}`} />
                  <span>Change Account Password</span>
                  {currentProfile?.has_password === false && (
                    <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                      Remaining *
                    </span>
                  )}
                </CardTitle>
                <CardDescription>
                  Update your login password anytime (Google-linked accounts can leave Current Password blank to set one)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {pwdMsg && (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium border ${
                      pwdMsg.type === 'success'
                        ? 'bg-[#ECFCCB] border-[#D9F99D] text-[#3F6212]'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {pwdMsg.text}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Current Password
                    </label>
                    <Input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Current password"
                      value={pwdForm.current_password}
                      onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                      <span>New Password</span>
                      <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Min 6 characters"
                      className={currentProfile?.has_password === false && !pwdForm.new_password ? 'border-rose-400 bg-rose-50/40 focus-visible:ring-rose-400' : ''}
                      value={pwdForm.new_password}
                      onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1 mb-1">
                      <span>Confirm New Password</span>
                      <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                      className={currentProfile?.has_password === false && !pwdForm.confirm_password ? 'border-rose-400 bg-rose-50/40 focus-visible:ring-rose-400' : ''}
                      value={pwdForm.confirm_password}
                      onChange={(e) => setPwdForm({ ...pwdForm, confirm_password: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pwdLoading}
                    onClick={handleChangeOwnPassword}
                    className="border-[#D9F99D] bg-[#FFF8EC] text-[#3F6212] hover:bg-[#ECFCCB]"
                  >
                    <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                    {pwdLoading ? 'Updating...' : 'Update Password'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: BILLING & GST */}
        {activeTab === 'billing' && (
          <div className="space-y-6 animate-in fade-in">
            <Card className="border-[#E3E7DF]">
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
                    <div className="h-10 px-3 bg-zinc-100 rounded-lg border border-[#E3E7DF] flex items-center text-xs font-bold text-zinc-800">
                      {(Number(formData.default_cgst_rate || 0) + Number(formData.default_sgst_rate || 0)).toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      Invoice Prefix
                    </label>
                    <Input
                      value={formData.invoice_prefix || ''}
                      onChange={(e) => setFormData({ ...formData, invoice_prefix: e.target.value })}
                      placeholder="e.g. ART-"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 block mb-1">
                      KOT Prefix
                    </label>
                    <Input
                      value={formData.kot_prefix || ''}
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
                    className="w-full text-xs rounded-lg border border-[#E3E7DF] p-2.5 focus:outline-none focus:ring-2 focus:ring-[#3F6212]"
                    value={formData.invoice_footer_message || ''}
                    onChange={(e) => setFormData({ ...formData, invoice_footer_message: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="roundoff"
                    checked={Boolean(formData.enable_round_off)}
                    onChange={(e) => setFormData({ ...formData, enable_round_off: e.target.checked })}
                    className="w-4 h-4 text-[#3F6212] rounded border-zinc-300"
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
            {/* DUAL PRINTER CONFIGURATION CARD */}
            <Card className="border-[#E3E7DF] shadow-xs">
              <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50/50 border-b border-[#E3E7DF] pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-start sm:items-center gap-2 text-[#1A2E05]">
                      <Printer className="w-5 h-5 text-[#3F6212] shrink-0 mt-0.5 sm:mt-0" />
                      <span>Dual KOT & Billing Thermal Printers Setup</span>
                    </CardTitle>
                    <CardDescription className="text-[#656D5E] mt-1">
                      Configure 2 separate thermal printers: <b>Cashier Counter Printer</b> (Invoices & Counter KOT) and <b>Kitchen KOT Printer</b> (Chef Orders & Preparation Notes).
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-[#ECFCCB] text-[#1A2E05] border-[#D9F99D] font-mono text-xs shrink-0 self-start sm:self-center whitespace-nowrap">
                    2 Station Setup
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-6 pt-6">
                {/* PRINTER 1: CASHIER PRINTER */}
                <div className="p-4 rounded-xl border-2 border-[#E3E7DF] bg-[#FFF8EC]/20 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E7DF]">
                    <div className="flex items-start sm:items-center gap-2.5">
                      <div className="w-9 h-9 shrink-0 rounded-lg bg-[#3F6212] text-white flex items-center justify-center font-bold shadow-2xs">
                        1
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#1A2E05] flex items-center gap-1.5">
                          <Receipt className="w-4 h-4 text-[#3F6212] shrink-0" />
                          <span>Printer 1: Cashier & Billing Counter</span>
                        </h4>
                        <p className="text-xs text-[#656D5E]">
                          Prints Complete KOT (Brews, Coffee, Mocktails for Bar prep + Kitchen food items) & GST Invoices
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestPrint('cashier')}
                      className="w-full sm:w-auto border-[#D9F99D] text-[#1A2E05] hover:bg-[#ECFCCB] text-xs font-bold gap-1.5 shadow-2xs shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#3F6212] shrink-0" />
                      Test Print Cashier Slip
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1">
                        Cashier Printer Label / Device Name
                      </label>
                      <Input
                        value={formData.cashier_printer_name}
                        onChange={(e) => setFormData({ ...formData, cashier_printer_name: e.target.value })}
                        placeholder="e.g. Cashier Thermal Printer (Epson / TVS / POS-80)"
                        className="text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1">
                        Cashier Roll Paper Width
                      </label>
                      <div className="flex gap-2">
                        <label className={`flex-1 flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          formData.cashier_printer_paper_width === 80
                            ? 'border-amber-600 bg-[#FFF8EC] text-[#1A2E05] shadow-2xs'
                            : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#FFF8EC]'
                        }`}>
                          <span>80mm (Standard)</span>
                          <input
                            type="radio"
                            name="cashier_paper_width"
                            checked={formData.cashier_printer_paper_width === 80}
                            onChange={() => setFormData({ ...formData, cashier_printer_paper_width: 80, thermal_printer_paper_width: 80 })}
                            className="text-[#3F6212]"
                          />
                        </label>
                        <label className={`flex-1 flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          formData.cashier_printer_paper_width === 58
                            ? 'border-amber-600 bg-[#FFF8EC] text-[#1A2E05] shadow-2xs'
                            : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#FFF8EC]'
                        }`}>
                          <span>58mm (Compact)</span>
                          <input
                            type="radio"
                            name="cashier_paper_width"
                            checked={formData.cashier_printer_paper_width === 58}
                            onChange={() => setFormData({ ...formData, cashier_printer_paper_width: 58, thermal_printer_paper_width: 58 })}
                            className="text-[#3F6212]"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="print_counter_copy"
                      checked={formData.print_counter_copy}
                      onChange={(e) => setFormData({ ...formData, print_counter_copy: e.target.checked })}
                      className="w-4 h-4 text-[#3F6212] rounded border-zinc-300"
                    />
                    <label htmlFor="print_counter_copy" className="text-xs font-medium text-zinc-800 cursor-pointer">
                      Print <b>Counter Audit Duplicate Copy</b> at Cashier whenever a KOT is generated
                    </label>
                  </div>
                </div>

                {/* PRINTER 2: KITCHEN KOT PRINTER */}
                <div className="p-4 rounded-xl border-2 border-[#E3E7DF] bg-[#FFF8EC]/20 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-orange-100">
                    <div className="flex items-start sm:items-center gap-2.5">
                      <div className="w-9 h-9 shrink-0 rounded-lg bg-[#3F6212] text-white flex items-center justify-center font-bold shadow-2xs">
                        2
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#1A2E05] flex items-center gap-1.5">
                          <ChefHat className="w-4 h-4 text-[#3F6212] shrink-0" />
                          <span>Printer 2: Kitchen KOT Printer (રસોડું)</span>
                        </h4>
                        <p className="text-xs text-[#656D5E]">
                          Prints Kitchen Food items only (Sandwiches, hot food & prep notes; no drinks)
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestPrint('kitchen')}
                      className="w-full sm:w-auto border-[#D9F99D] text-orange-950 hover:bg-orange-100 text-xs font-bold gap-1.5 shadow-2xs shrink-0"
                    >
                      <ChefHat className="w-3.5 h-3.5 text-[#3F6212] shrink-0" />
                      Test Print Kitchen KOT
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1">
                        Kitchen Printer Label / Device Name
                      </label>
                      <Input
                        value={formData.kitchen_printer_name}
                        onChange={(e) => setFormData({ ...formData, kitchen_printer_name: e.target.value })}
                        placeholder="e.g. Kitchen Thermal Printer (Kitchen Station / Bar Line)"
                        className="text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-zinc-700 block mb-1">
                        Kitchen Roll Paper Width
                      </label>
                      <div className="flex gap-2">
                        <label className={`flex-1 flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          formData.kitchen_printer_paper_width === 80
                            ? 'border-orange-600 bg-[#FFF8EC] text-orange-950 shadow-2xs'
                            : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#FFF8EC]'
                        }`}>
                          <span>80mm (Recommended for Kitchen)</span>
                          <input
                            type="radio"
                            name="kitchen_paper_width"
                            checked={formData.kitchen_printer_paper_width === 80}
                            onChange={() => setFormData({ ...formData, kitchen_printer_paper_width: 80 })}
                            className="text-[#3F6212]"
                          />
                        </label>
                        <label className={`flex-1 flex items-center justify-between p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          formData.kitchen_printer_paper_width === 58
                            ? 'border-orange-600 bg-[#FFF8EC] text-orange-950 shadow-2xs'
                            : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#FFF8EC]'
                        }`}>
                          <span>58mm (Compact)</span>
                          <input
                            type="radio"
                            name="kitchen_paper_width"
                            checked={formData.kitchen_printer_paper_width === 58}
                            onChange={() => setFormData({ ...formData, kitchen_printer_paper_width: 58 })}
                            className="text-[#3F6212]"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="print_kitchen_copy"
                        checked={formData.print_kitchen_copy}
                        onChange={(e) => setFormData({ ...formData, print_kitchen_copy: e.target.checked })}
                        className="w-4 h-4 text-[#3F6212] rounded border-zinc-300"
                      />
                      <label htmlFor="print_kitchen_copy" className="text-xs font-medium text-zinc-800 cursor-pointer">
                        Enable <b>Kitchen KOT Dispatch</b>
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="auto_print_kot"
                        checked={formData.auto_print_kot}
                        onChange={(e) => setFormData({ ...formData, auto_print_kot: e.target.checked })}
                        className="w-4 h-4 text-[#3F6212] rounded border-zinc-300"
                      />
                      <label htmlFor="auto_print_kot" className="text-xs font-medium text-zinc-800 cursor-pointer">
                        Automatically pop up print dialog when sending KOT from POS
                      </label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: STAFF & ROLES */}
        {activeTab === 'staff' && (
          <div className="space-y-6 animate-in fade-in">
            {staffError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {staffError}
              </div>
            )}
            {staffSuccess && (
              <div className="p-3 rounded-lg bg-[#ECFCCB] border border-[#D9F99D] text-[#3F6212] text-xs font-medium">
                {staffSuccess}
              </div>
            )}

            {/* Create Staff Login */}
            <Card className="border-[#E3E7DF]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#3F6212]" />
                  Add Role-Based Staff Login
                </CardTitle>
                <CardDescription>
                  Create dedicated login credentials for Waiters (POS order-only), Cashiers, Kitchen Chefs, or Managers. Staff sign in on the main login page using their email/username and password.
                </CardDescription>
                {(() => {
                  const plan = (tenant?.plan || 'starter').toLowerCase();
                  const waiterMax = plan === 'enterprise' ? '∞' : plan === 'pro' ? 5 : 2;
                  const waiterCnt = staffList.filter((s) => s.role === 'waiter').length;
                  const cashierCnt = staffList.filter((s) => s.role === 'cashier').length;
                  const kitchenCnt = staffList.filter((s) => s.role === 'kitchen_staff').length;
                  const managerCnt = staffList.filter((s) => s.role === 'manager').length;
                  return (
                    <div className="flex flex-wrap gap-2 pt-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-[#ECFCCB] text-[#3F6212] font-semibold border border-[#D9F99D]">
                        Waiters: {waiterCnt} / {waiterMax}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF8EC] text-[#1A2E05] font-medium border border-[#E3E7DF]">
                        Cashier: {cashierCnt} / 1
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF8EC] text-[#1A2E05] font-medium border border-[#E3E7DF]">
                        Kitchen Chef: {kitchenCnt} / 1
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF8EC] text-[#1A2E05] font-medium border border-[#E3E7DF]">
                        Store Manager: {managerCnt} / 1
                      </span>
                    </div>
                  );
                })()}
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-[#656D5E] block mb-1">Full Name *</label>
                    <Input
                      autoComplete="off"
                      placeholder="e.g. Rahul Sharma"
                      value={newStaff.full_name}
                      onChange={(e) => setNewStaff({ ...newStaff, full_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#656D5E] block mb-1">Login Email / Username *</label>
                    <Input
                      autoComplete="off"
                      placeholder="e.g. waiter1@cafe.com"
                      value={newStaff.email}
                      onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#656D5E] block mb-1">Phone (optional)</label>
                    <Input
                      autoComplete="off"
                      placeholder="10-digit mobile"
                      value={newStaff.phone}
                      onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#656D5E] block mb-1">Password * (min 6 chars)</label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Set login password"
                      value={newStaff.password}
                      onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#656D5E] block mb-1">Role *</label>
                    <select
                      value={availableStaffRoles.length > 0 ? newStaff.role : ''}
                      disabled={availableStaffRoles.length === 0}
                      onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as any })}
                      className="flex h-10 w-full rounded-lg border border-[#E3E7DF] bg-white px-3 py-2 text-sm text-[#1A2E05] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/40 disabled:bg-zinc-100 disabled:text-zinc-500"
                    >
                      {availableStaffRoles.length === 0 ? (
                        <option value="">All role limits reached for your plan</option>
                      ) : (
                        availableStaffRoles.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={creatingStaff || availableStaffRoles.length === 0}
                    onClick={handleCreateStaff}
                  >
                    <UserPlus className="w-4 h-4 mr-1.5" />
                    {creatingStaff ? 'Creating...' : 'Create Staff Login'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Existing Staff Accounts */}
            <Card className="border-[#E3E7DF]">
              <CardHeader>
                <CardTitle>Active Staff &amp; Role Logins</CardTitle>
                <CardDescription>
                  Manage roles, reset passwords, or disable staff access anytime
                </CardDescription>
              </CardHeader>
              <CardContent>
                {staffLoading ? (
                  <p className="text-xs text-[#656D5E] py-4">Loading staff accounts...</p>
                ) : (
                  <div className="space-y-3">
                    {staffList.map((staff) => {
                      const isSelf = staff.id === currentProfile?.id;
                      const isOwner = staff.role === 'super_admin';
                      return (
                        <div
                          key={staff.id}
                          className="p-3 rounded-xl bg-[#FFF8EC] border border-[#E3E7DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-xs text-[#1A2E05]">{staff.full_name}</p>
                              <Badge variant={staff.role === 'waiter' ? 'success' : 'outline'} className="capitalize text-[10px]">
                                {staff.role === 'waiter' ? 'Waiter (POS Only)' : staff.role.replace('_', ' ')}
                              </Badge>
                              {isSelf && (
                                <span className="text-[10px] font-medium text-[#3F6212]">(You)</span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#656D5E] mt-0.5">
                              {staff.email} {staff.phone ? `• ${staff.phone}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {!isOwner && (
                              <select
                                value={staff.role}
                                onChange={(e) => handleUpdateStaff(staff.id, { role: e.target.value })}
                                className="text-xs bg-white border border-[#E3E7DF] rounded-md px-2 py-1 text-[#1A2E05]"
                              >
                                <option value="waiter">Waiter (POS Only)</option>
                                <option value="cashier">Cashier</option>
                                <option value="kitchen_staff">Kitchen Chef</option>
                                <option value="manager">Manager</option>
                              </select>
                            )}

                            {resetPwdId === staff.id ? (
                              <div className="flex items-center gap-1">
                                <Input
                                  type="password"
                                  placeholder="New password"
                                  value={resetPwdValue}
                                  onChange={(e) => setResetPwdValue(e.target.value)}
                                  className="h-7 w-32 text-xs"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="primary"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => handleUpdateStaff(staff.id, { password: resetPwdValue })}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => { setResetPwdId(null); setResetPwdValue(''); }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                onClick={() => { setResetPwdId(staff.id); setResetPwdValue(''); }}
                                title="Reset Password"
                              >
                                <KeyRound className="w-3 h-3 mr-1" />
                                Password
                              </Button>
                            )}

                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStaff(staff.id, { is_active: !staff.is_active })}
                                className="cursor-pointer"
                                title="Toggle Active Status"
                              >
                                <Badge variant={staff.is_active ? 'success' : 'destructive'} className="text-[10px]">
                                  {staff.is_active ? 'Active' : 'Disabled'}
                                </Badge>
                              </button>
                            )}

                            {!isSelf && !isOwner && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStaff(staff.id, staff.full_name)}
                                className="p-1.5 rounded-md text-red-600 hover:bg-red-50 transition-colors"
                                title="Remove Staff"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E3E7DF]">
          <Button type="submit" variant="primary" size="md">
            <Save className="w-4 h-4 mr-1.5" />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

