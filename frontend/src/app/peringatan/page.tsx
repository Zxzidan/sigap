'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  FileText,
  Flame,
  Info,
  Lock,
  Mountain,
  Radio,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { CapTelemetryPanel } from '@/components/CapTelemetryPanel';
import { formatRelativeMinutes, formatWibTime } from '@/lib/geo';
import type { GroundMovementItem } from '@/lib/types';

function summarizeText(text: string | null | undefined, maxLen = 115): string {
  if (!text) return 'Tanggapan lapangan tim PVMBG Badan Geologi.';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).replace(/[,\s;:.]+$/, '')}…`;
}

function getLevelBadgeStyle(level: number): string {
  if (level >= 4) return 'bg-[#FDF2F2] text-[#C62828] border-[#F5D0D0] dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-900';
  if (level === 3) return 'bg-[#FFF5EB] text-[#C45500] border-[#F7D9B9] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-900';
  if (level === 2) return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-900';
  return 'bg-[#EDF7EE] text-[#2E7D32] border-[#C6E4C9] dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900';
}

export default function PeringatanCapPage() {
  const {
    ready,
    capFeed,
    magmaV2Dashboard,
    earthquakes,
    isLoadingPublicApi,
    isRefreshing,
    isOffline,
    lastUpdatedAt,
    refreshData,
  } = useApp();

  const [selectedLandslide, setSelectedLandslide] = useState<GroundMovementItem | null>(null);

  if (!ready) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
        <div className="h-72 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        <div className="h-96 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      </div>
    );
  }

  const isV2Live = Boolean(magmaV2Dashboard?.available);
  const groundMovements = magmaV2Dashboard?.ground_movements ?? [];
  const pressReleases = magmaV2Dashboard?.press_releases ?? [];
  const volcanoLevels = magmaV2Dashboard?.volcano_levels ?? [];
  const rektekItems = magmaV2Dashboard?.rektek ?? [];
  const stats = magmaV2Dashboard?.statistics;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Aliran peringatan real-time{' '}
          <strong className="text-[var(--text)] font-semibold">
            {isV2Live ? 'CAP v1.2 & MAGMA API v2' : 'CAP v1.2 (VEN & VONA)'}
          </strong>{' '}
          · Sinkronisasi{' '}
          <span className="tabular-nums font-medium text-[var(--text)]">
            {formatWibTime(magmaV2Dashboard?.fetched_at || capFeed?.fetched_at || lastUpdatedAt)}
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

      {/* Kajian Gempa Bumi (Live via MAGMA API v2) */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
                Kajian Gempa Bumi ({earthquakes.length})
              </h2>
              {isV2Live ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDF7EE] text-[#2E7D32] border border-[#C6E4C9] dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-900 whitespace-nowrap">
                  <Radio className="h-3 w-3" />
                  Live · MAGMA API v2
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)] whitespace-nowrap">
                  <Lock className="h-3 w-3" />
                  Snapshot Lokal
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {isV2Live
                ? 'Kajian geologi gempabumi & potensi tsunami real-time dari PVMBG'
                : 'Menampilkan data snapshot kajian gempabumi terakhir'}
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

      {/* Tanggapan Gerakan Tanah / Longsor Live (MAGMA API v2) */}
      {groundMovements.length > 0 && (
        <section className="tb-card overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Mountain className="h-5 w-5 text-[var(--brand)]" />
                <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
                  Tanggapan Gerakan Tanah ({groundMovements.length})
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E6F3F2] text-[#1F5F5B] border border-[#BFE0DD] dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-900 whitespace-nowrap">
                  Live · PVMBG
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Laporan tanggapan darurat longsor &amp; kerentanan lereng resmi Badan Geologi
              </p>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {groundMovements.map((item) => {
              const areaLabel = [item.regency, item.province].filter(Boolean).join(', ') || 'Indonesia';
              return (
                <article
                  key={item.id}
                  className="p-4 rounded-[16px] border border-[var(--border)] bg-[var(--bg)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand)] truncate max-w-[170px]">
                        {areaLabel}
                      </span>
                      {item.occurred_at && (
                        <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
                          {formatRelativeMinutes(item.occurred_at)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {summarizeText(item.description, 105)}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                      {item.vulnerability ? `Zona ${item.vulnerability}` : 'Kajian PVMBG'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLandslide(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[var(--brand-soft)] text-[var(--brand)] text-[11px] font-semibold hover:opacity-90 transition-opacity shrink-0"
                    >
                      <Info className="h-3 w-3" />
                      <span>Detail</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Ringkasan Nasional Gunung Api & Laporan Khusus PVMBG */}
      {isV2Live && (volcanoLevels.length > 0 || pressReleases.length > 0 || rektekItems.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          {/* Left: National Volcano Levels + 7-Day Telemetry + Rektek */}
          <section className="xl:col-span-5 tb-card p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-[var(--brand)]" />
                  <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
                    Status Gunung Api Nasional
                  </h2>
                </div>
                {stats && (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)] tabular-nums whitespace-nowrap">
                    {magmaV2Dashboard?.period_days ?? 7} hr: {stats.var} VAR · {stats.ven} VEN · {stats.vona} VONA
                  </span>
                )}
              </div>

              {volcanoLevels.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {volcanoLevels.map((lvl) => (
                    <div
                      key={lvl.level}
                      className={`p-3.5 rounded-[14px] border ${getLevelBadgeStyle(lvl.level)}`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold">
                          Level {lvl.level} · {lvl.status || 'Aktif'}
                        </span>
                        <span className="text-xl font-bold tabular-nums">{lvl.count}</span>
                      </div>
                      {lvl.volcanoes.length > 0 && (
                        <p className="text-[11px] opacity-85 mt-1.5 leading-snug">
                          {lvl.volcanoes.slice(0, 4).join(', ')}
                          {lvl.volcanoes.length > 4 ? ` +${lvl.volcanoes.length - 4}` : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {rektekItems.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-[var(--brand)]" />
                    Rekomendasi Teknis Terbaru
                  </p>
                  <div className="space-y-2">
                    {rektekItems.map((item) => (
                      <div
                        key={item.domain}
                        className="p-3 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold text-[var(--brand)]">
                            {item.label}
                          </span>
                          <p className="text-xs font-medium text-[var(--text)] leading-snug mt-0.5">
                            {item.title}
                          </p>
                        </div>
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 p-1.5 rounded-lg text-[var(--brand)] hover:bg-[var(--brand-soft)] transition-colors"
                            aria-label={`Buka ${item.label}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Right: Official PVMBG Press Releases / Laporan Khusus */}
          <section className="xl:col-span-7 tb-card overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[var(--brand)]" />
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
                    Laporan Khusus &amp; Siaran Pers PVMBG
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Publikasi resmi perkembangan aktivitas geologi Indonesia
                  </p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] flex-1">
              {pressReleases.map((pr) => (
                <div
                  key={pr.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {pr.volcano_name && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand)]">
                          G. {pr.volcano_name}
                        </span>
                      )}
                      {pr.letter_number && (
                        <span className="text-[11px] text-[var(--text-muted)] font-mono">
                          {pr.letter_number}
                        </span>
                      )}
                      {pr.date && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          · {formatRelativeMinutes(pr.date)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[var(--text)] leading-snug">
                      {pr.title}
                    </p>
                  </div>

                  {pr.detail_url && (
                    <a
                      href={pr.detail_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--brand)] hover:border-[var(--brand)] shrink-0 self-start sm:self-center whitespace-nowrap"
                    >
                      <span>Buka Resmi</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Detail Modal for Ground Movement / Landslide */}
      {selectedLandslide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="landslide-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          onClick={() => setSelectedLandslide(null)}
        >
          <div
            className="w-full max-w-lg rounded-[20px] bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)]">
                  Tanggapan Gerakan Tanah · PVMBG
                </p>
                <h3
                  id="landslide-modal-title"
                  className="text-base font-bold text-[var(--text-heading)] mt-0.5 leading-snug"
                >
                  {selectedLandslide.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLandslide(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
                aria-label="Tutup detail gerakan tanah"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--border)]">
                  <p className="text-[var(--text-muted)]">Wilayah</p>
                  <p className="font-semibold text-[var(--text)] mt-0.5">
                    {[
                      selectedLandslide.village,
                      selectedLandslide.district,
                      selectedLandslide.regency,
                      selectedLandslide.province,
                    ]
                      .filter(Boolean)
                      .join(', ') || 'Indonesia'}
                  </p>
                </div>
                <div className="p-3 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--border)]">
                  <p className="text-[var(--text-muted)]">Kerentanan / Pelapor</p>
                  <p className="font-semibold text-[var(--text)] mt-0.5">
                    {selectedLandslide.vulnerability || selectedLandslide.reporter || 'PVMBG'}
                  </p>
                </div>
              </div>

              {selectedLandslide.description && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                    Deskripsi Kejadian
                  </p>
                  <p className="text-[var(--text)] leading-relaxed">
                    {selectedLandslide.description}
                  </p>
                </div>
              )}

              {selectedLandslide.recommendation && (
                <div className="p-4 rounded-[14px] bg-[var(--brand-soft)]/70 border border-[var(--brand)]/20">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)] mb-1">
                    Rekomendasi Resmi PVMBG
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                    {selectedLandslide.recommendation}
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[var(--border)] flex items-center justify-between gap-3 bg-[var(--surface-subtle)]/40">
              {selectedLandslide.share_url ? (
                <a
                  href={selectedLandslide.share_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] hover:underline"
                >
                  <span>Buka Laporan Resmi MAGMA</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">Sumber: MAGMA Indonesia</span>
              )}
              <button
                type="button"
                onClick={() => setSelectedLandslide(null)}
                className="h-9 px-4 rounded-[10px] bg-[var(--brand)] text-white text-xs font-semibold hover:bg-[var(--brand-hover)]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
