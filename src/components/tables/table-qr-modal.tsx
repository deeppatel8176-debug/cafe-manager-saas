'use client';

import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { CafeTable, CafeSettings } from '@/types';
import { X, Printer, Download, Copy, ExternalLink, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/store/toast-store';
import { useAuthStore } from '@/lib/store/auth-store';

interface TableQrModalProps {
  table: CafeTable | null;
  settings: CafeSettings;
  isOpen: boolean;
  onClose: () => void;
}

export function TableQrModal({ table, settings, isOpen, onClose }: TableQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const printAreaRef = useRef<HTMLDivElement>(null);
  const { tenant } = useAuthStore();
  const [fallbackTenantId, setFallbackTenantId] = useState<string>('');

  useEffect(() => {
    if (isOpen && !tenant?.id && !(table as any)?.tenant_id && !(settings as any)?.tenant_id) {
      fetch('/api/auth/me')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.tenant?.id) setFallbackTenantId(d.tenant.id);
        })
        .catch(() => {});
    }
  }, [isOpen, tenant?.id, table, settings]);

  const resolvedTenantId = tenant?.id || (table as any)?.tenant_id || (settings as any)?.tenant_id || fallbackTenantId || '';
  const qrToken = (table as any)?.qr_token || '';
  const queryParts: string[] = [];
  if (resolvedTenantId) queryParts.push(`tenant=${encodeURIComponent(resolvedTenantId)}`);
  if (qrToken) queryParts.push(`token=${encodeURIComponent(qrToken)}`);
  const tenantSuffix = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

  const orderUrl =
    table && typeof window !== 'undefined'
      ? `${window.location.origin}/t/${encodeURIComponent(table.table_number)}${tenantSuffix}`
      : '';

  useEffect(() => {
    if (table && isOpen) {
      const url = `${window.location.origin}/t/${encodeURIComponent(table.table_number)}${tenantSuffix}`;
      QRCode.toDataURL(url, {
        width: 360,
        margin: 2,
        color: {
          dark: '#1c1917',
          light: '#ffffff',
        },
      })
        .then((dataUri) => setQrDataUrl(dataUri))
        .catch(console.error);
    }
  }, [table, isOpen, tenantSuffix]);

  if (!isOpen || !table) return null;

  const handleCopyLink = () => {
    if (orderUrl && typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(orderUrl);
      toast.success('Link Copied', `Ordering link for Table ${table.table_number} copied!`);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR-${table.table_number}-${settings.cafe_name || 'PieCafe'}.png`;
    a.click();
    toast.success('QR Downloaded', `Saved QR image for Table ${table.table_number}`);
  };

  const handlePrintStandee = () => {
    if (!printAreaRef.current) return;
    const printContents = printAreaRef.current.innerHTML;
    const printWindow = window.open('', '_blank', 'width=600,height=800');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Table Standee - ${table.table_number}</title>
          <style>
            @page {
              size: 100mm 150mm;
              margin: 4mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              margin: 0;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #fff;
              color: #18181b;
            }
            .standee {
              width: 92mm;
              height: 140mm;
              border: 2px solid #e4e4e7;
              border-radius: 16px;
              padding: 16px;
              box-sizing: border-box;
              text-align: center;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
            }
            .logo-img {
              width: 48px;
              height: 48px;
              border-radius: 50%;
              object-fit: cover;
              margin: 0 auto 6px;
              display: block;
            }
            .cafe-name {
              font-size: 16px;
              font-weight: 900;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin: 0;
            }
            .table-badge {
              display: inline-block;
              background: #fef3c7;
              border: 1.5px solid #d97706;
              color: #78350f;
              padding: 4px 16px;
              border-radius: 9999px;
              font-size: 18px;
              font-weight: 900;
              margin: 8px auto 0;
              letter-spacing: 0.5px;
            }
            .qr-img {
              width: 60mm;
              height: 60mm;
              margin: 8px auto;
              display: block;
            }
            .scan-text {
              font-size: 13px;
              font-weight: 800;
              color: #18181b;
              margin: 4px 0 2px;
            }
            .steps {
              font-size: 10px;
              color: #71717a;
              line-height: 1.4;
              margin: 0;
            }
            .footer {
              font-size: 9px;
              color: #a1a1aa;
              border-top: 1px dashed #e4e4e7;
              padding-top: 6px;
              margin-top: 6px;
            }
          </style>
        </head>
        <body>
          <div class="standee">
            ${printContents}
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
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#E3E7DF] animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Table QR Code Standee</h3>
              <p className="text-[11px] text-[#ECFCCB] font-mono">
                {table.table_number} ({table.section_name})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content / Preview */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center bg-[#F7F8F5]/50">
          {/* Printable Acrylic Table Tent Card */}
          <div className="w-64 bg-white rounded-2xl p-5 border-2 border-[#D9F99D] shadow-md text-center flex flex-col items-center">
            <div ref={printAreaRef} className="w-full">
              {/* Logo & Cafe Brand */}
              <img
                src={settings.logo_url || '/logo.png'}
                alt="Cafe Logo"
                className="logo-img w-12 h-12 rounded-full object-cover mx-auto mb-1.5 border border-[#E3E7DF]"
              />
              <h2 className="cafe-name font-black text-xs uppercase tracking-wide text-[#1A2E05]">
                {settings.cafe_name || 'CafeSync Manager'}
              </h2>

              {/* Table Number Pill */}
              <div className="table-badge my-2 inline-block bg-[#ECFCCB] text-[#1A2E05] font-black text-sm font-mono px-3 py-1 rounded-full border border-[#D9F99D]">
                TABLE {table.table_number}
              </div>

              {/* High Res QR Code */}
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR for ${table.table_number}`}
                  className="qr-img w-40 h-40 mx-auto my-1 border border-[#E3E7DF] rounded-lg"
                />
              ) : (
                <div className="w-40 h-40 mx-auto bg-zinc-100 rounded-lg animate-pulse flex items-center justify-center text-xs text-zinc-400">
                  Generating QR...
                </div>
              )}

              {/* Scan Callout */}
              <p className="scan-text text-xs font-black text-zinc-800 mt-1">
                Scan to Order from Phone
              </p>
              <p className="steps text-[10px] text-[#656D5E] mt-0.5 leading-tight">
                Camera / Google Lens • Instant Kitchen Dispatch
              </p>

              <div className="footer text-[9px] text-zinc-400 border-t border-dashed border-[#E3E7DF] pt-2 mt-2">
                Powered by CafeSync Smart Engine
              </div>
            </div>
          </div>

          {/* Direct URL pill */}
          <div className="mt-4 w-full flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-[#E3E7DF] text-xs text-[#656D5E] font-mono">
            <span className="truncate flex-1 pl-1 text-[11px]">{orderUrl}</span>
            <button
              onClick={handleCopyLink}
              className="p-1 rounded hover:bg-zinc-100 text-[#656D5E] hover:text-[#1A2E05]"
              title="Copy URL"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <a
              href={orderUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1 rounded hover:bg-zinc-100 text-[#3F6212]"
              title="Test Open"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-[#F7F8F5] border-t border-[#E3E7DF] flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadQr}
            className="border-zinc-300 text-zinc-700 hover:bg-zinc-100 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Save QR Image
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handlePrintStandee}
            className="bg-[#3F6212] hover:bg-[#365314] text-white text-xs font-bold flex items-center gap-1.5 px-4"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Acrylic Standee
          </Button>
        </div>
      </div>
    </div>
  );
}

