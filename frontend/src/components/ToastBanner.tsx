'use client';

import React from 'react';
import { X, BellRing, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useApp } from './AppProvider';

export function ToastBanner() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const styles = {
    info: { bg: '#1F5F5B', text: '#FFFFFF', Icon: BellRing },
    success: { bg: '#2E7D32', text: '#FFFFFF', Icon: CheckCircle2 },
    warning: { bg: '#EF6C00', text: '#FFFFFF', Icon: AlertTriangle },
    danger: { bg: '#C62828', text: '#FFFFFF', Icon: AlertTriangle },
  }[toast.tone];

  const Icon = styles.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed top-4 left-1/2 -translate-x-1/2 z-[1200] w-[calc(100%-2rem)] max-w-md rounded-2xl p-4 shadow-xl flex items-start gap-3"
      style={{ backgroundColor: styles.bg, color: styles.text }}
    >
      <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm leading-snug">{toast.title}</p>
        {toast.body && <p className="text-xs opacity-95 mt-1 leading-relaxed">{toast.body}</p>}
      </div>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Tutup notifikasi"
        className="p-1 rounded-lg hover:bg-black/15"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
