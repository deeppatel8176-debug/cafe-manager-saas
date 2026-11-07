'use client';

import React from 'react';
import { useToastStore, ToastItem } from '@/lib/store/toast-store';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, ChefHat, X } from 'lucide-react';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const getIcon = () => {
    switch (toast.type) {
      case 'kot':
        return <ChefHat className="w-5 h-5 text-amber-600 shrink-0" />;
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />;
      case 'info':
      default:
        return <Info className="w-5 h-5 text-blue-600 shrink-0" />;
    }
  };

  const getBorderColor = () => {
    switch (toast.type) {
      case 'kot':
        return 'border-amber-300 bg-amber-50/95 text-amber-950 shadow-amber-500/10';
      case 'success':
        return 'border-emerald-300 bg-emerald-50/95 text-emerald-950 shadow-emerald-500/10';
      case 'error':
        return 'border-red-300 bg-red-50/95 text-red-950 shadow-red-500/10';
      case 'warning':
        return 'border-amber-300 bg-amber-50/95 text-amber-950 shadow-amber-500/10';
      case 'info':
      default:
        return 'border-blue-300 bg-blue-50/95 text-blue-950 shadow-blue-500/10';
    }
  };

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl backdrop-blur-md transition-all duration-200 animate-in slide-in-from-right-5 fade-in ${getBorderColor()}`}
      role="alert"
    >
      <div className="mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <h4 className="text-xs font-bold leading-tight tracking-wide">{toast.title}</h4>
        {toast.message && (
          <p className="text-[11px] mt-0.5 text-zinc-700 leading-normal opacity-90 break-words">
            {toast.message}
          </p>
        )}
        {toast.type === 'kot' && toast.kotNumber && (
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-mono font-semibold">
            <span className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900">
              {toast.kotNumber}
            </span>
            {toast.orderNumber && (
              <span className="text-zinc-600">Ref: #{toast.orderNumber}</span>
            )}
          </div>
        )}
      </div>
      <button
        onClick={onClose}
        className="text-zinc-400 hover:text-zinc-700 p-1 rounded-md hover:bg-black/5 transition-colors shrink-0"
        title="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

