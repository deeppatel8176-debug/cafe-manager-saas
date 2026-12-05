'use client';

import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Send,
  Sparkles,
  AlertTriangle,
  Info,
  Gift,
  Trash2,
  Power,
  RefreshCw,
  Users,
  Calendar,
} from 'lucide-react';
import {
  getAnnouncements,
  createAnnouncement,
  toggleAnnouncementStatus,
  deleteAnnouncement,
  type PlatformAnnouncement,
} from '../actions';

const TYPE_META: Record<
  PlatformAnnouncement['type'],
  { label: string; badgeClass: string; bannerClass: string; Icon: React.ElementType }
> = {
  info: {
    label: 'General Info',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    bannerClass: 'bg-blue-50 border-blue-200 text-blue-950',
    Icon: Info,
  },
  feature: {
    label: 'New Feature',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    bannerClass: 'bg-purple-50 border-purple-200 text-purple-950',
    Icon: Sparkles,
  },
  offer: {
    label: 'Offer / Promo',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bannerClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    Icon: Gift,
  },
  warning: {
    label: 'Alert / Maintenance',
    badgeClass: 'bg-[#F7F8F5] text-[#3F6212] border-[#D9F99D]',
    bannerClass: 'bg-[#F7F8F5] border-[#D9F99D] text-[#1A2E05]',
    Icon: AlertTriangle,
  },
};

const AUDIENCE_LABELS: Record<PlatformAnnouncement['target_audience'], string> = {
  all: 'All Subscribers',
  active: 'Active Paid Cafes',
  trial: 'Free Trial Users',
  starter: 'Starter Plan Only',
  pro: 'Pro Plan Only',
  enterprise: 'Enterprise Plan Only',
};

export default function AdminNotificationsPage() {
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<PlatformAnnouncement['type']>('feature');
  const [audience, setAudience] = useState<PlatformAnnouncement['target_audience']>('all');
  const [expiresAt, setExpiresAt] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const list = await getAnnouncements();
      setAnnouncements(list);
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    setSending(true);
    setFeedback(null);
    const res = await createAnnouncement({
      title,
      message,
      type,
      target_audience: audience,
      expires_at: expiresAt || null,
    });

    if (res?.success) {
      setTitle('');
      setMessage('');
      setExpiresAt('');
      setFeedback({ kind: 'success', text: 'Announcement published to subscribers!' });
      await loadAnnouncements();
    } else {
      setFeedback({ kind: 'error', text: res?.error || 'Failed to publish announcement.' });
    }
    setSending(false);
  };

  const handleToggle = async (item: PlatformAnnouncement) => {
    await toggleAnnouncementStatus(item.id, item.is_active);
    await loadAnnouncements();
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id);
    await loadAnnouncements();
  };

  const previewMeta = TYPE_META[type];
  const PreviewIcon = previewMeta.Icon;

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A2E05]">
            Notifications &amp; Announcements
          </h1>
          <p className="text-xs text-[#656D5E] mt-0.5">
            Broadcast product updates, offers, or maintenance alerts to cafe subscribers
          </p>
        </div>

        <button
          onClick={loadAnnouncements}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-800 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#3F6212] ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Compose Form */}
        <div className="lg:col-span-2 rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E3E7DF] pb-3">
            <div className="w-8 h-8 rounded-lg bg-[#3F6212] text-white flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1A2E05]">New Announcement</h2>
              <p className="text-[11px] text-[#656D5E]">Appears in subscriber dashboards &amp; notification bell</p>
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

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., New Kitchen Display Sounds Released!"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Message</label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a concise announcement for your cafe owners..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30 focus:border-[#BEF264] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as PlatformAnnouncement['type'])}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30"
                >
                  <option value="feature">New Feature</option>
                  <option value="offer">Offer / Promo</option>
                  <option value="info">General Info</option>
                  <option value="warning">Alert / Maintenance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Target Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as PlatformAnnouncement['target_audience'])}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30"
                >
                  <option value="all">All Subscribers</option>
                  <option value="active">Active Paid Only</option>
                  <option value="trial">Free Trial Users</option>
                  <option value="starter">Starter Plan</option>
                  <option value="pro">Pro Plan</option>
                  <option value="enterprise">Enterprise Plan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">
                Auto-Expire Date <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] focus:outline-none focus:ring-2 focus:ring-[#3F6212]/30"
              />
            </div>

            {/* Live Subscriber Preview */}
            {(title || message) && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#656D5E]">
                  Subscriber Preview
                </span>
                <div className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${previewMeta.bannerClass}`}>
                  <PreviewIcon className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold">{title || 'Announcement Title'}</p>
                    <p className="opacity-85 mt-0.5 break-words">{message || 'Announcement message...'}</p>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="w-full py-2.5 px-4 rounded-xl bg-[#3F6212] hover:bg-[#631D23] disabled:opacity-60 text-white text-xs font-bold shadow-md shadow-black/5 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Publishing...' : 'Send Announcement'}</span>
            </button>
          </form>
        </div>

        {/* Right: Sent Announcements History */}
        <div className="lg:col-span-3 rounded-2xl border border-[#E3E7DF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E7DF] pb-3">
            <h2 className="text-sm font-extrabold text-[#1A2E05]">
              Published Announcements ({announcements.length})
            </h2>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {announcements.filter((a) => a.is_active).length} Active
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[#656D5E]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#3F6212]" />
              Loading announcements...
            </div>
          ) : announcements.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#656D5E]">
              No announcements published yet. Create your first one on the left!
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {announcements.map((item) => {
                const meta = TYPE_META[item.type] || TYPE_META.info;
                const Icon = meta.Icon;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 transition-all ${
                      item.is_active
                        ? 'border-[#E3E7DF] bg-[#F7F8F5]'
                        : 'border-[#E3E7DF] bg-[#F7F8F5]/70 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`p-2 rounded-lg border shrink-0 ${meta.badgeClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs font-extrabold text-[#1A2E05]">{item.title}</h3>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                item.is_active
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-zinc-100 text-[#656D5E] border-[#E3E7DF]'
                              }`}
                            >
                              {item.is_active ? 'Live' : 'Paused'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-700 mt-1 break-words">{item.message}</p>
                          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-[#656D5E]">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Users className="w-3 h-3 text-[#3F6212]" />
                              {AUDIENCE_LABELS[item.target_audience] || item.target_audience}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(item.created_at).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                            {item.expires_at && (
                              <span className="text-[#3F6212] font-medium">
                                Expires:{' '}
                                {new Date(item.expires_at).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleToggle(item)}
                          title={item.is_active ? 'Pause announcement' : 'Activate announcement'}
                          className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            item.is_active
                              ? 'border-[#E3E7DF] bg-white text-[#3F6212] hover:bg-[#F7F8F5]'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          title="Delete announcement"
                          className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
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
