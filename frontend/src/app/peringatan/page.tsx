'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, RefreshCw } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { CapTelemetryPanel } from '@/components/CapTelemetryPanel';
import { formatRelativeMinutes, formatWibTime } from '@/lib/geo';

export default function PeringatanCapPage() {
  const {
    ready,
    capFeed,
    earthquakes,
    isLoadingPublicApi,
    isRefreshing,
    isOffline,
    lastUpdatedAt,
    refreshData,
  } = useApp();

  if (!ready) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
        <div className="h-72 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        <div className="h-96 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Aliran peringatan real-time <strong className="text-[var(--text)] font-semibold">CAP v1.2 (VEN &amp; VONA)</strong> · Sinkronisasi{' '}
          <span className="tabular-nums font-medium text-[var(--text)]">
            {formatWibTime(capFeed?.fetched_at || lastUpdatedAt)}
          </span>
        </p>

        <button
          type="button"
          onClick={refreshData}
          disabled={isRefreshing || isOffline}
          className="h-10 px-4 rounded-[12px] bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Segarkan Feed</span>
        </button>
      </div>

      {/* Full Live CAP v1.2 Telemetry, Ash Compass, and Interactive Alert Stream */}
      <CapTelemetryPanel feed={capFeed} loading={isLoadingPublicApi} />

      {/* Kajian Gempa Bumi */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
                Kajian Gempa Bumi ({earthquakes.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)] whitespace-nowrap">
                <Lock className="h-3 w-3" />
                Private API v2
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Data snapshot · live via <code className="font-mono">/api/v2/earthquake-tsunami</code>
            </p>
          </div>
          <Link
            href="/peta"
            className="text-xs font-semibold text-[var(--brand)] hover:underline whitespace-nowrap"
          >
            Lihat di Peta ›
          </Link>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {earthquakes.map((q) => (
            <Link
              key={q.id}
              href={`/gempa/${q.id}`}
              className="p-4 rounded-[16px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--brand)] transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className="h-10 w-10 rounded-[12px] flex items-center justify-center font-bold text-sm text-white shrink-0 tabular-nums"
                  style={{
                    backgroundColor:
                      q.magnitude >= 5.0 || q.tsunami_potential ? '#C62828' : '#EF6C00',
                  }}
                >
                  {q.magnitude.toFixed(1)}
                </span>
                <div className="text-right">
                  <span className="block text-xs font-semibold text-[var(--text)] tabular-nums">
                    {q.distance_km !== undefined ? `${q.distance_km} km` : '-'}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    {formatRelativeMinutes(q.time)}
                  </span>
                </div>
              </div>
              <div>
                <p className="font-semibold text-xs sm:text-sm text-[var(--text)] leading-snug">
                  {q.region}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                  Kedalaman {q.depth_km} km · {q.tsunami_potential ? 'Potensi Tsunami' : 'Tanpa Tsunami'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
