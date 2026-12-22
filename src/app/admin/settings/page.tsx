'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  Mail,
  Phone,
  MapPin,
  Clock,
  Building2,
  Save,
  RefreshCw,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import {
  getPlatformContactInfo,
  updatePlatformContactInfo,
  getSupportInquiries,
  deleteSupportInquiry,
  type PlatformContactInfo,
  type SupportInquiryRecord,
} from '../actions';

export default function AdminSupportSettingsPage() {
  const [form, setForm] = useState<PlatformContactInfo>({
    support_email: 'support@cafemanager.io',
    support_phone: '+91 98765 43210',
    support_hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST (24/7 SLA for Enterprise).',
    company_name: 'CafeSync Hospitality Technologies',
    office_address: 'SG Highway, Bodakdev, Ahmedabad, Gujarat 380054, India',
  });
  const [inquiries, setInquiries] = useState<SupportInquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [contactInfo, inquiryList] = await Promise.all([
        getPlatformContactInfo(),
        getSupportInquiries(),
      ]);
      setForm(contactInfo);
      setInquiries(inquiryList);
    } catch (err) {
      console.error('Failed to load support settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await updatePlatformContactInfo(form);
    if (res?.success && res.contact) {
      setForm(res.contact);
      setFeedback({
        kind: 'success',
        text: 'Business contact details updated! Changes are now live on the landing page.',
      });
    } else {
      setFeedback({ kind: 'error', text: res?.error || 'Failed to save settings.' });
    }
    setSaving(false);
  };

  const handleDeleteInquiry = async (id: string) => {
    const res = await deleteSupportInquiry(id);
    if (res.success) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">Support &amp; Contact Settings</h1>
          <p className="text-xs text-[#656D5E] mt-0.5">
            Manage the public business contact details shown on your landing page and view incoming inquiries
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#3F6212] ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Edit Contact Details */}
        <div className="lg:col-span-2 rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E3E7DF] pb-3">
            <div className="w-8 h-8 rounded-lg bg-[#3F6212] text-white flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1A2E05]">Public Business Contact</h2>
              <p className="text-[11px] text-[#656D5E]">Shown dynamically in the Landing Page Contact section</p>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border ${
                feedback.kind === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#3F6212]" /> Support Email
              </label>
              <input
                type="email"
                required
                value={form.support_email}
                onChange={(e) => setForm({ ...form, support_email: e.target.value })}
                placeholder="support@yourdomain.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#3F6212]" /> Phone &amp; WhatsApp Number
              </label>
              <input
                type="text"
                required
                value={form.support_phone}
                onChange={(e) => setForm({ ...form, support_phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#3F6212]" /> Support Hours
              </label>
              <input
                type="text"
                required
                value={form.support_hours}
                onChange={(e) => setForm({ ...form, support_hours: e.target.value })}
                placeholder="Mon – Sat, 9:00 AM – 8:00 PM IST"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#3F6212]" /> Company / Business Name
              </label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="CafeSync Hospitality Technologies"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#3F6212]" /> Registered Office Address
              </label>
              <textarea
                rows={2}
                required
                value={form.office_address}
                onChange={(e) => setForm({ ...form, office_address: e.target.value })}
                placeholder="Full office address..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving || loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#3F6212] hover:bg-[#365314] disabled:opacity-60 text-white text-xs font-bold shadow-md shadow-black/5 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Contact Details'}</span>
            </button>
          </form>
        </div>

        {/* Right: Recent Support Inquiries */}
        <div className="lg:col-span-3 rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E7DF] pb-3">
            <h2 className="text-sm font-extrabold text-[#1A2E05] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#3F6212]" />
              Recent Support Inquiries ({inquiries.length})
            </h2>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[#656D5E]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#3F6212]" />
              Loading inquiries...
            </div>
          ) : inquiries.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#656D5E]">
              No inquiries received yet from the landing page form.
            </div>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {inquiries.map((inq) => {
                const isEmail = inq.contact.includes('@');
                const dt = new Date(inq.created_at);
                return (
                  <div
                    key={inq.id}
                    className="rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-xs text-[#1A2E05]">
                        {inq.name}
                        {inq.cafe_name && (
                          <span className="ml-2 text-[11px] font-semibold text-[#3F6212] bg-[#ECFCCB] px-2 py-0.5 rounded-full">
                            {inq.cafe_name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400">
                          {dt.toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          ·{' '}
                          {dt.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteInquiry(inq.id)}
                          title="Delete inquiry"
                          className="p-1 rounded-md text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <a
                      href={isEmail ? `mailto:${inq.contact}` : `tel:${inq.contact.replace(/\s+/g, '')}`}
                      className="inline-block text-xs font-mono text-[#3F6212] font-semibold hover:underline"
                    >
                      {inq.contact}
                    </a>
                    <p className="text-xs text-zinc-700 leading-relaxed break-words">{inq.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
