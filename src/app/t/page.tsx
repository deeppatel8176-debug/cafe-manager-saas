'use client';

import React from 'react';
import { QrCode } from 'lucide-react';

export default function CustomerTableSelectorPage() {
  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
      <div className="bg-white border border-[#E3E7DF] rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#ECFCCB] border border-[#D9F99D] flex items-center justify-center mx-auto">
          <QrCode className="w-7 h-7 text-[#3F6212]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-[#1A2E05]">Scan Your Table QR Code</h1>
          <p className="text-xs text-[#656D5E] leading-relaxed">
            For customer privacy and order security, each table has its own verified QR code. Please scan the QR standee placed on your table to open the menu and place an order.
          </p>
        </div>
      </div>
    </div>
  );
}
