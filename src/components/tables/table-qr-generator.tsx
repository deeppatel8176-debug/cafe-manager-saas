'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { CafeTable, CafeSettings } from '@/types';
import {
  QrCode,
  Printer,
  Download,
  Copy,
  ExternalLink,
  Sparkles,
  Wifi,
  Layers,
  Check,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/store/toast-store';
import { useAuthStore } from '@/lib/store/auth-store';

interface TableQrGeneratorProps {
  tables: CafeTable[];
  settings: CafeSettings;
}

export function TableQrGenerator({ tables, settings }: TableQrGeneratorProps) {
  const { tenant } = useAuthStore();
  const resolvedCafeName = (settings?.cafe_name || tenant?.name || '').trim();
  const defaultWifiLabel = `Free Wi-Fi: ${resolvedCafeName || 'Cafe'} Guest`;

  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id || 'custom');
  const [customTableNumber, setCustomTableNumber] = useState<string>('T-01');
  const [customTagline, setCustomTagline] = useState<string>('Scan with Phone Camera to Order & Pay');
  const [wifiInfo, setWifiInfo] = useState<string>(defaultWifiLabel);
  const wifiEditedRef = useRef<boolean>(false);
  const [qrSize, setQrSize] = useState<'standee' | 'sticker' | 'thermal'>('standee');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [batchQrData, setBatchQrData] = useState<{ table: CafeTable; qrUrl: string }[]>([]);

  const previewRef = useRef<HTMLDivElement>(null);
  const batchPrintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wifiEditedRef.current && resolvedCafeName) {
      setWifiInfo(`Free Wi-Fi: ${resolvedCafeName} Guest`);
    }
  }, [resolvedCafeName]);

  // Active table
  const activeTable = tables.find((t) => t.id === selectedTableId);
  const activeTableNumber = activeTable ? activeTable.table_number : customTableNumber;

  const [fallbackTenantId, setFallbackTenantId] = useState<string>('');

  useEffect(() => {
    if (!tenant?.id && !(settings as any)?.tenant_id) {
      fetch('/api/auth/me')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.tenant?.id) setFallbackTenantId(d.tenant.id);
        })
        .catch(() => {});
    }
  }, [tenant?.id, settings]);

  const resolvedTenantId = tenant?.id || (activeTable as any)?.tenant_id || (settings as any)?.tenant_id || fallbackTenantId || '';
  const activeQrToken = (activeTable as any)?.qr_token || '';
  const queryParts: string[] = [];
  if (resolvedTenantId) queryParts.push(`tenant=${encodeURIComponent(resolvedTenantId)}`);
  if (activeQrToken) queryParts.push(`token=${encodeURIComponent(activeQrToken)}`);
  const tenantSuffix = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

  const currentHost = typeof window !== 'undefined' ? window.location.origin : 'https://cafe-manager-saas.vercel.app';
  const targetUrl = `${currentHost}/t/${encodeURIComponent(activeTableNumber)}${tenantSuffix}`;

  // Generate QR for active preview
  useEffect(() => {
    if (targetUrl) {
      QRCode.toDataURL(targetUrl, {
        width: 400,
        margin: 2,
        color: {
          dark: '#1c1917',
          light: '#ffffff',
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch(console.error);
    }
  }, [targetUrl]);

  // Pre-generate QR for batch print
  useEffect(() => {
    async function genBatch() {
      const results: { table: CafeTable; qrUrl: string }[] = [];
      for (const tbl of tables) {
        const tblParts: string[] = [];
        const tblTenant = (tbl as any).tenant_id || resolvedTenantId;
        if (tblTenant) tblParts.push(`tenant=${encodeURIComponent(tblTenant)}`);
        if ((tbl as any).qr_token) tblParts.push(`token=${encodeURIComponent((tbl as any).qr_token)}`);
        const tblTenantSuffix = tblParts.length > 0 ? `?${tblParts.join('&')}` : '';
        const u = `${currentHost}/t/${encodeURIComponent(tbl.table_number)}${tblTenantSuffix}`;
        try {
          const qr = await QRCode.toDataURL(u, {
            width: 320,
            margin: 2,
            color: { dark: '#1c1917', light: '#ffffff' },
          });
          results.push({ table: tbl, qrUrl: qr });
        } catch (e) {
          console.error(e);
        }
      }
      setBatchQrData(results);
    }
    if (tables.length > 0) genBatch();
  }, [tables, currentHost, resolvedTenantId]);

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(targetUrl);
      toast.success('Link Copied', `Ordering URL for Table ${activeTableNumber} copied to clipboard!`);
    }
  };

  const handleDownloadImage = () => {
    if (!qrCodeDataUrl) return;
    const a = document.createElement('a');
    a.href = qrCodeDataUrl;
    a.download = `QR-${activeTableNumber}-${settings.cafe_name || 'Cafe'}.png`;
    a.click();
    toast.success('QR Code Downloaded', `Saved QR image for Table ${activeTableNumber}`);
  };

  const handlePrintSingle = () => {
    if (!previewRef.current) return;
    const html = previewRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=600,height=800');
    if (!win) {
      window.print();
      return;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Table Standee - ${activeTableNumber}</title>
          <style>
            @page {
              size: ${qrSize === 'thermal' ? '80mm auto' : qrSize === 'sticker' ? '85mm 85mm' : '100mm 150mm'};
              margin: 4mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              margin: 0;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #fff;
              color: #18181b;
            }
            .standee-container {
              width: 100%;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="standee-container">
            ${html}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handlePrintBatchAll = () => {
    if (!batchPrintRef.current) return;
    const html = batchPrintRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=900,height=900');
    if (!win) {
      window.print();
      return;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>All Table Standees - Batch Print</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 8mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              margin: 0;
              padding: 0;
              background: #fff;
              color: #18181b;
            }
            .grid-container {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 16px;
            }
            .standee-card {
              border: 2px dashed #cbd5e1;
              border-radius: 16px;
              padding: 20px;
              text-align: center;
              page-break-inside: avoid;
              box-sizing: border-box;
            }
          </style>
        </head>
        <body>
          <div class="grid-container">
            ${html}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E3E7DF] shadow-xs overflow-hidden">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-orange-600 p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
            <QrCode className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold tracking-wider bg-white/25 px-2 py-0.5 rounded-full">
                Petpooja Smart POS
              </span>
              <span className="text-xs text-[#ECFCCB] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Instant Phone Ordering
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight mt-0.5">
              Table QR Code & Standee Generator
            </h2>
            <p className="text-xs text-[#ECFCCB] mt-0.5">
              Generate, customize, and print high-resolution QR standees for all cafe tables
            </p>
          </div>
        </div>

        {/* Global Batch Print Button */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrintBatchAll}
            className="bg-white text-[#1A2E05] hover:bg-[#F7F8F5] font-bold text-xs shadow-md border-0 flex items-center gap-1.5 py-2.5 px-4"
          >
            <Layers className="w-4 h-4 text-[#3F6212]" />
            Batch Print All Tables ({tables.length})
          </Button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Customization Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* 1. Table Selector */}
          <div>
            <label className="text-xs font-bold text-zinc-800 uppercase tracking-wider block mb-2">
              1. Select Table
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tables.map((tbl) => (
                <button
                  key={tbl.id}
                  onClick={() => setSelectedTableId(tbl.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${selectedTableId === tbl.id
                      ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] ring-2 ring-[#3F6212]/30'
                      : 'border-[#E3E7DF] hover:bg-[#F7F8F5] text-zinc-700'
                    }`}
                >
                  <span className="font-mono font-bold text-xs block">{tbl.table_number}</span>
                  <span className="text-[10px] text-[#656D5E] truncate block">{tbl.section_name}</span>
                </button>
              ))}

              <button
                onClick={() => setSelectedTableId('custom')}
                className={`p-2.5 rounded-xl border text-center transition-all ${selectedTableId === 'custom'
                    ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] ring-2 ring-[#3F6212]/30 font-bold'
                    : 'border-dashed border-zinc-300 hover:bg-[#F7F8F5] text-[#656D5E]'
                  }`}
              >
                <span className="text-xs font-semibold block">+ Custom Table</span>
              </button>
            </div>

            {selectedTableId === 'custom' && (
              <div className="mt-3">
                <input
                  type="text"
                  value={customTableNumber}
                  onChange={(e) => setCustomTableNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. T-04, ROOFTOP-1"
                  className="w-full text-xs font-mono font-bold uppercase p-2.5 rounded-xl border border-[#E3E7DF] focus:ring-2 focus:ring-[#3F6212]/20 focus:border-[#3F6212] outline-none"
                />
              </div>
            )}
          </div>

          {/* 2. Format / Size Template */}
          <div>
            <label className="text-xs font-bold text-zinc-800 uppercase tracking-wider block mb-2">
              2. Standee Size Template
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setQrSize('standee')}
                className={`p-2 rounded-xl border text-xs font-semibold transition-all ${qrSize === 'standee'
                    ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] font-bold ring-1 ring-[#3F6212]/30'
                    : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#F7F8F5]'
                  }`}
              >
                Acrylic Tent
                <span className="text-[10px] text-zinc-400 block font-normal">4 x 6 inch</span>
              </button>

              <button
                onClick={() => setQrSize('sticker')}
                className={`p-2 rounded-xl border text-xs font-semibold transition-all ${qrSize === 'sticker'
                    ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] font-bold ring-1 ring-[#3F6212]/30'
                    : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#F7F8F5]'
                  }`}
              >
                Table Sticker
                <span className="text-[10px] text-zinc-400 block font-normal">Square 3x3&quot;</span>
              </button>

              <button
                onClick={() => setQrSize('thermal')}
                className={`p-2 rounded-xl border text-xs font-semibold transition-all ${qrSize === 'thermal'
                    ? 'border-amber-600 bg-[#F7F8F5] text-[#1A2E05] font-bold ring-1 ring-[#3F6212]/30'
                    : 'border-[#E3E7DF] text-[#656D5E] hover:bg-[#F7F8F5]'
                  }`}
              >
                Thermal Roll
                <span className="text-[10px] text-zinc-400 block font-normal">80mm Paper</span>
              </button>
            </div>
          </div>

          {/* 3. Text Customization */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-zinc-800 uppercase tracking-wider block">
              3. Text & Wi-Fi Details
            </label>

            <div>
              <span className="text-[11px] font-semibold text-[#656D5E] block mb-1">
                Scan Callout Tagline
              </span>
              <input
                type="text"
                value={customTagline}
                onChange={(e) => setCustomTagline(e.target.value)}
                placeholder="Scan with Phone Camera to Order"
                className="w-full text-xs p-2 rounded-xl border border-[#E3E7DF] focus:ring-2 focus:ring-[#3F6212]/20 focus:border-[#3F6212] outline-none"
              />
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#656D5E] block mb-1">
                Optional Wi-Fi / Footer Note
              </span>
              <input
                type="text"
                value={wifiInfo}
                onChange={(e) => {
                  wifiEditedRef.current = true;
                  setWifiInfo(e.target.value);
                }}
                placeholder={`${defaultWifiLabel} / pass: 1234`}
                className="w-full text-xs p-2 rounded-xl border border-[#E3E7DF] focus:ring-2 focus:ring-[#3F6212]/20 focus:border-[#3F6212] outline-none"
              />
            </div>
          </div>

          {/* 4. Live URL Pill */}
          <div className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-1.5">
            <span className="text-[10px] font-bold text-[#1A2E05] uppercase tracking-wider block">
              QR Target Mobile URL
            </span>
            <div className="flex items-center justify-between gap-2 font-mono text-xs text-zinc-800 bg-white p-2 rounded-lg border border-[#E3E7DF]">
              <span className="truncate text-[11px]">{targetUrl}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleCopyLink}
                  className="p-1 text-[#656D5E] hover:text-[#3F6212] rounded hover:bg-zinc-100"
                  title="Copy URL"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 text-[#3F6212] hover:text-[#1A2E05] rounded hover:bg-zinc-100"
                  title="Test in New Tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Standee Visual Preview (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-[#F7F8F5] rounded-2xl p-6 border border-[#E3E7DF]/80">
          <div className="text-center mb-4">
            <span className="text-xs font-bold text-[#656D5E] uppercase tracking-wider">
              Live Preview: Table {activeTableNumber}
            </span>
          </div>

          {/* Standee Container (Printable target) */}
          <div className="bg-white rounded-2xl p-6 border-2 border-[#D9F99D] shadow-xl max-w-xs w-full text-center flex flex-col items-center">
            <div ref={previewRef} className="w-full">
              {/* Brand Logo & Name */}
              <img
                src={settings.logo_url || '/logo.png'}
                alt="CafeSync Manager Logo"
                className="w-14 h-14 rounded-full object-cover mx-auto mb-2 border border-[#E3E7DF] shadow-xs"
              />
              <h3 className="font-black text-sm uppercase tracking-wider text-[#1A2E05]">
                {settings.cafe_name || 'CafeSync Manager'}
              </h3>
              {settings.tagline && (
                <p className="text-[10px] text-[#656D5E] mt-0.5">{settings.tagline}</p>
              )}

              {/* Table Pill */}
              <div className="my-3 inline-block bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black text-base font-mono px-5 py-1.5 rounded-full shadow-sm">
                TABLE {activeTableNumber}
              </div>

              {/* QR Code */}
              <div className="p-2 bg-white rounded-xl border border-[#E3E7DF] inline-block my-1 shadow-2xs">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt={`QR Code for Table ${activeTableNumber}`}
                    className="w-48 h-48 mx-auto"
                  />
                ) : (
                  <div className="w-48 h-48 bg-zinc-100 flex items-center justify-center text-xs text-zinc-400">
                    Generating...
                  </div>
                )}
              </div>

              {/* Callouts */}
              <p className="font-extrabold text-xs text-[#1A2E05] mt-2">{customTagline}</p>
              <p className="text-[10px] text-[#656D5E] mt-0.5 leading-tight">
                Camera / Google Lens • Instant Kitchen Dispatch
              </p>

              {wifiInfo && (
                <div className="mt-3 pt-2 border-t border-dashed border-[#E3E7DF] text-[10px] text-[#1A2E05] font-medium flex items-center justify-center gap-1">
                  <Wifi className="w-3 h-3 text-[#3F6212]" />
                  <span>{wifiInfo}</span>
                </div>
              )}

              <div className="text-[8px] text-zinc-400 mt-2 tracking-wider uppercase">
                Powered by CafeSync Smart Engine
              </div>
            </div>
          </div>

          {/* Quick Action Toolbar */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadImage}
              className="border-zinc-300 text-zinc-700 hover:bg-white text-xs flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4 text-[#656D5E]" />
              Download PNG
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handlePrintSingle}
              className="bg-[#3F6212] hover:bg-[#365314] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm px-4"
            >
              <Printer className="w-4 h-4" />
              Print Table {activeTableNumber} Standee
            </Button>
          </div>
        </div>
      </div>

      {/* Hidden Batch Print Template for All Tables */}
      <div className="hidden">
        <div ref={batchPrintRef}>
          {batchQrData.map((item) => (
            <div key={item.table.id} className="standee-card">
              <img
                src={settings.logo_url || '/logo.png'}
                alt="Logo"
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  margin: '0 auto 6px',
                  display: 'block',
                }}
              />
              <div style={{ fontWeight: 900, fontSize: '14px', textTransform: 'uppercase' }}>
                {settings.cafe_name || 'CafeSync Manager'}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  background: '#fef3c7',
                  border: '1.5px solid #d97706',
                  color: '#78350f',
                  padding: '4px 16px',
                  borderRadius: '9999px',
                  fontSize: '16px',
                  fontWeight: 900,
                  margin: '8px auto',
                }}
              >
                TABLE {item.table.table_number}
              </div>
              <img
                src={item.qrUrl}
                alt={`QR ${item.table.table_number}`}
                style={{ width: '160px', height: '160px', margin: '6px auto', display: 'block' }}
              />
              <div style={{ fontWeight: 800, fontSize: '11px', marginTop: '4px' }}>
                {customTagline}
              </div>
              <div style={{ fontSize: '9px', color: '#71717a' }}>
                Camera / Google Lens • Instant Kitchen Dispatch
              </div>
              {wifiInfo && (
                <div style={{ fontSize: '9px', color: '#b45309', marginTop: '6px' }}>
                  {wifiInfo}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
