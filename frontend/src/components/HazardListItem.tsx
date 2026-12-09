import React from 'react';
import Link from 'next/link';
import { ChevronRight, Mountain, Activity } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { Earthquake, Volcano } from '@/lib/types';
import { formatRelativeMinutes } from '@/lib/geo';

export function VolcanoHazardRow({ volcano }: { volcano: Volcano }) {
  return (
    <Link
      href={`/gunung/${volcano.slug}`}
      className="min-h-[60px] flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)] transition-colors border-b last:border-b-0 border-[var(--border)]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${volcano.level_color}1A`, color: volcano.level_color }}
        >
          <Mountain className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm sm:text-base text-[var(--text)] truncate">
              {volcano.name}
            </span>
            <StatusBadge level={volcano.level} label={volcano.level_label} size="sm" />
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
            {volcano.province} · radius bahaya {volcano.danger_radius_km} km
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 text-sm font-semibold text-[var(--text-muted)]">
        {volcano.distance_km !== undefined && <span>{volcano.distance_km} km</span>}
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </div>
    </Link>
  );
}

export function EarthquakeHazardRow({ quake }: { quake: Earthquake }) {
  const isStrong = quake.magnitude >= 5.0 || quake.tsunami_potential;

  return (
    <Link
      href={`/gempa/${quake.id}`}
      className="min-h-[60px] flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)] transition-colors border-b last:border-b-0 border-[var(--border)]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-sm"
          style={{
            backgroundColor: isStrong ? '#C628281A' : '#1F5F5B1A',
            color: isStrong ? '#C62828' : 'var(--brand)',
          }}
        >
          <Activity className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm sm:text-base text-[var(--text)]">
              Gempa M{quake.magnitude.toFixed(1)}
            </span>
            {quake.tsunami_potential && (
              <span className="rounded-full px-2 py-0.5 text-[11px] font-bold bg-[#C62828] text-white">
                Potensi Tsunami
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
            {quake.region} · {formatRelativeMinutes(quake.time)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 text-sm font-semibold text-[var(--text-muted)]">
        {quake.distance_km !== undefined && <span>{quake.distance_km} km</span>}
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </div>
    </Link>
  );
}
