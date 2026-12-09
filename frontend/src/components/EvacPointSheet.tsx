'use client';

import React from 'react';
import { BookmarkCheck, Navigation, Phone, Users, X } from 'lucide-react';
import type { EvacuationPoint } from '@/lib/types';

interface EvacPointSheetProps {
  point: EvacuationPoint | null;
  onClose: () => void;
  onSaveToPlan: (point: EvacuationPoint) => void;
  savedId?: number | null;
}

export function EvacPointSheet({ point, onClose, onSaveToPlan, savedId }: EvacPointSheetProps) {
  if (!point) return null;

  const mapsRouteUrl = `https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`;
  const isSaved = savedId === point.id;

  return (
    <div
      className="fixed bottom-4 left-0 sm:left-64 right-0 z-[900] max-w-2xl mx-auto px-3"
      role="region"
      aria-label="Detail titik evakuasi"
    >
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-2xl">
        <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto mb-3" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              Titik Evakuasi · {point.district}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text)] mt-0.5">{point.name}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{point.address}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel titik evakuasi"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--text)]">
          {point.distance_km !== undefined && (
            <span className="px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
              {point.distance_km} km dari Anda
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)]">
            <Users className="h-3.5 w-3.5" /> Kapasitas {point.capacity} orang
          </span>
          {point.contact_phone && (
            <a
              href={`tel:${point.contact_phone}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] text-[var(--brand)]"
            >
              <Phone className="h-3.5 w-3.5" /> {point.contact_phone}
            </a>
          )}
        </div>

        {point.facilities.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {point.facilities.map((fac, idx) => (
              <span
                key={idx}
                className="text-[11px] px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--text-muted)]"
              >
                {fac}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <a
            href={mapsRouteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tb-btn text-white text-sm"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <Navigation className="h-4 w-4" />
            <span>Buka Rute</span>
          </a>
          <button
            type="button"
            onClick={() => onSaveToPlan(point)}
            className="tb-btn border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] text-sm"
          >
            <BookmarkCheck className="h-4 w-4 text-[var(--brand)]" />
            <span>{isSaved ? 'Tersimpan di rencana' : 'Simpan ke rencana'}</span>
          </button>
        </div>

        <p className="mt-2 text-[11px] text-[var(--text-muted)]">Sumber: {point.source}</p>
      </div>
    </div>
  );
}
