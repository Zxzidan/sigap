'use client';

import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Send, X } from 'lucide-react';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  text: string;
}

export function ShareModal({ open, onClose, title, text }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(
    typeof window !== 'undefined' ? window.location.origin : 'https://tangguhbumi.id'
  )}&text=${encodeURIComponent(text)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[1300] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 id="share-modal-title" className="text-lg font-bold">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela bagikan"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <pre className="whitespace-pre-wrap font-sans text-sm bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl p-3.5 text-[var(--text)] leading-relaxed max-h-60 overflow-y-auto">
          {text}
        </pre>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tb-btn text-white text-sm"
            style={{ backgroundColor: '#1E8E3E' }}
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>
          <a
            href={tgUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tb-btn text-white text-sm"
            style={{ backgroundColor: '#0088CC' }}
          >
            <Send className="h-4 w-4" />
            <span>Telegram</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="tb-btn border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] text-sm"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Disalin!' : 'Salin teks'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
