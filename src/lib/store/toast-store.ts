import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'kot';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  kotNumber?: string;
  orderNumber?: string;
  tableName?: string;
  duration?: number; // ms
}

interface ToastStore {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  kot: (kotNumber: string, orderNumber: string, tableName?: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newToast: ToastItem = { ...toast, id };

    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));

    const duration = toast.duration ?? (toast.type === 'kot' ? 5000 : 3500);
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, duration);

    return id;
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  success: (title, message) => {
    useToastStore.getState().addToast({ type: 'success', title, message });
  },

  error: (title, message) => {
    useToastStore.getState().addToast({ type: 'error', title, message, duration: 4500 });
  },

  warning: (title, message) => {
    useToastStore.getState().addToast({ type: 'warning', title, message });
  },

  info: (title, message) => {
    useToastStore.getState().addToast({ type: 'info', title, message });
  },

  kot: (kotNumber, orderNumber, tableName) => {
    useToastStore.getState().addToast({
      type: 'kot',
      title: `KOT Sent: ${kotNumber}`,
      message: `Order #${orderNumber} ${tableName ? `(${tableName})` : ''} sent to Kitchen Display System!`,
      kotNumber,
      orderNumber,
      tableName,
      duration: 5000,
    });
  },
}));

// Quick export helper
export const toast = {
  success: (title: string, message?: string) => useToastStore.getState().success(title, message),
  error: (title: string, message?: string) => useToastStore.getState().error(title, message),
  warning: (title: string, message?: string) => useToastStore.getState().warning(title, message),
  info: (title: string, message?: string) => useToastStore.getState().info(title, message),
  kot: (kotNumber: string, orderNumber: string, tableName?: string) =>
    useToastStore.getState().kot(kotNumber, orderNumber, tableName),
};

