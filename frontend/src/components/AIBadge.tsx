'use client';

import React, { useState } from 'react';
import { Info, Sparkles } from 'lucide-react';

export function AIBadge({ label = 'Ringkasan otomatis. Rujukan resmi: MAGMA.' }: { label?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-[var(--border)] bg-[var(--brand-soft)] text-[var(--brand)]"
        aria-expanded={open}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Ringkasan otomatis</span>
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <p className="text-xs text-[var(--text-muted)] bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl p-2.5 max-w-prose">
          {label} Sistem hanya menyederhanakan teks laporan PVMBG tanpa menambah angka atau instruksi keselamatan baru.
        </p>
      )}
    </div>
  );
}
