'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  CloudFog,
  Compass,
  ExternalLink,
  Flame,
  Plane,
  Radio,
  Wind,
} from 'lucide-react';
import { fetchCapAlertDetail } from '@/lib/api';
import { formatRelativeMinutes, formatWibTime } from '@/lib/geo';
import type {
  AviationColorCode,
  CapAlertDetail,
  CapAlertEntry,
  CapFeedPayload,
} from '@/lib/types';

interface CapTelemetryPanelProps {
  feed: CapFeedPayload | null;
  loading: boolean;
}

const AVIATION_META: Record<
  AviationColorCode,
  { label: string; hex: string; badge: string }
> = {
  RED: {
    label: 'RED',
    hex: '#C62828',
    badge: 'bg-rose-600 text-white',
  },
  ORANGE: {
    label: 'ORANGE',
    hex: '#EF6C00',
    badge: 'bg-orange-600 text-white',
  },
  YELLOW: {
    label: 'YELLOW',
    hex: '#D97706',
    badge: 'bg-amber-400 text-slate-950',
  },
  GREEN: {
    label: 'GREEN',
    hex: '#2E7D32',
    badge: 'bg-emerald-700 text-white',
  },
};

const COMPASS_AXES: { key: string; short: string; angleDeg: number }[] = [
  { key: 'Utara', short: 'U', angleDeg: -90 },
  { key: 'Timur Laut', short: 'TL', angleDeg: -45 },
  { key: 'Timur', short: 'T', angleDeg: 0 },
  { key: 'Tenggara', short: 'TG', angleDeg: 45 },
  { key: 'Selatan', short: 'S', angleDeg: 90 },
  { key: 'Barat Daya', short: 'BD', angleDeg: 135 },
  { key: 'Barat', short: 'B', angleDeg: 180 },
  { key: 'Barat Laut', short: 'BL', angleDeg: 225 },
];

function AshCompassRose({ counts }: { counts: Record<string, number> }) {
  const maxCount = Math.max(1, ...COMPASS_AXES.map((a) => counts[a.key] ?? 0));
  const totalObs = COMPASS_AXES.reduce((acc, a) => acc + (counts[a.key] ?? 0), 0);
  const cx = 96;
  const cy = 96;
  const maxR = 62;

  const polygonPoints = COMPASS_AXES.map((axis) => {
    const val = counts[axis.key] ?? 0;
    const ratio = totalObs > 0 ? Math.max(0.14, val / maxCount) : 0.14;
    const rad = (axis.angleDeg * Math.PI) / 180;
    const x = cx + Math.cos(rad) * maxR * ratio;
    const y = cy + Math.sin(rad) * maxR * ratio;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 192 192"
        className="w-44 h-44"
        role="img"
        aria-label="Kompas arah sebaran abu vulkanik dari data CAP terbaru"
      >
        {/* Concentric grid rings */}
        {[0.33, 0.66, 1].map((r) => (
          <circle
            key={r}
            cx={cx}
            cy={cy}
            r={maxR * r}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray={r < 1 ? '3 3' : undefined}
          />
        ))}
        {/* Crosshair axes */}
        {COMPASS_AXES.map((axis) => {
          const rad = (axis.angleDeg * Math.PI) / 180;
          const x2 = cx + Math.cos(rad) * maxR;
          const y2 = cy + Math.sin(rad) * maxR;
          const lx = cx + Math.cos(rad) * (maxR + 17);
          const ly = cy + Math.sin(rad) * (maxR + 17);
          const count = counts[axis.key] ?? 0;
          return (
            <g key={axis.key}>
              <line
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                fontWeight={count > 0 ? '800' : '600'}
                fill={count > 0 ? 'var(--text)' : 'var(--text-muted)'}
              >
                {axis.short}
              </text>
            </g>
          );
        })}
        {/* Observed ash plume polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(239, 108, 0, 0.24)"
          stroke="#EF6C00"
          strokeWidth="2"
        />
        {COMPASS_AXES.map((axis) => {
          const val = counts[axis.key] ?? 0;
          if (val <= 0) return null;
          const rad = (axis.angleDeg * Math.PI) / 180;
          const r = maxR * Math.max(0.14, val / maxCount);
          const px = cx + Math.cos(rad) * r;
          const py = cy + Math.sin(rad) * r;
          return (
            <circle
              key={`pt-${axis.key}`}
              cx={px}
              cy={py}
              r="3.5"
              fill="#EF6C00"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
          );
        })}
        <circle cx={cx} cy={cy} r="3" fill="var(--brand)" />
      </svg>
      <p className="text-[11px] text-[var(--text-muted)] text-center mt-1">
        {totalObs > 0 ? (
          <>
            Berdasarkan <strong className="text-[var(--text)] tabular-nums">{totalObs}</strong> observasi arah abu CAP terbaru
          </>
        ) : (
          'Belum ada arah sebaran abu tercatat pada feed saat ini'
        )}
      </p>
    </div>
  );
}

export function CapTelemetryPanel({ feed, loading }: CapTelemetryPanelProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'ven' | 'vona'>('all');
  const [volcanoFilter, setVolcanoFilter] = useState<string>('all');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [onDemandDetails, setOnDemandDetails] = useState<Record<string, CapAlertDetail>>({});
  const [loadingDetailKey, setLoadingDetailKey] = useState<string | null>(null);

  const alerts = feed?.alerts ?? [];
  const analytics = feed?.analytics;

  const uniqueVolcanoNames = useMemo(() => {
    const names = new Set<string>();
    alerts.forEach((a) => {
      if (a.volcano_name) names.add(a.volcano_name);
    });
    return Array.from(names);
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (volcanoFilter !== 'all' && a.volcano_name !== volcanoFilter) return false;
      return true;
    });
  }, [alerts, typeFilter, volcanoFilter]);

  const handleToggleAlert = async (entry: CapAlertEntry) => {
    const key = `${entry.type}:${entry.identifier}`;
    if (expandedKey === key) {
      setExpandedKey(null);
      return;
    }

    setExpandedKey(key);
    if (!entry.detail && !onDemandDetails[key]) {
      setLoadingDetailKey(key);
      try {
        const res = await fetchCapAlertDetail(entry.type, entry.identifier);
        setOnDemandDetails((prev) => ({ ...prev, [key]: res.data }));
      } catch {
        // Keep summary-only view on error
      } finally {
        setLoadingDetailKey(null);
      }
    }
  };

  if (loading && !feed) {
    return (
      <section className="tb-card p-6 sm:p-7 space-y-6" aria-busy="true">
        <div className="h-6 w-72 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="lg:col-span-3 h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
      </section>
    );
  }

  if (!feed || !feed.available || !analytics) {
    return (
      <section className="tb-card p-6 sm:p-7 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Radio className="h-5 w-5 text-[var(--brand)]" />
            <div>
              <h2 className="text-base font-extrabold text-[var(--text)]">
                Feed Peringatan Vulkanik Live (CAP v1.2)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Endpoint Publik PVMBG: <code className="font-mono">/api/public/cap/feed</code>
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)]">
            Menunggu Koneksi
          </span>
        </div>
        <p className="text-sm text-[var(--text-muted)]">
          {feed?.error || 'Feed real-time VEN & VONA dari PVMBG sedang tidak dapat dijangkau. Gunakan tombol Segarkan untuk mencoba kembali.'}
        </p>
      </section>
    );
  }

  const maxVolcanoAlerts = Math.max(
    1,
    ...analytics.volcano_activity.map((v) => v.total_alerts)
  );
  const telemetryItems = analytics.eruption_telemetry.slice(0, 6);
  const maxAshHeight = Math.max(
    100,
    ...telemetryItems.map((t) => t.ash_height_m ?? 0)
  );
  const maxAmplitude = Math.max(
    10,
    ...telemetryItems.map((t) => t.amplitude_mm ?? 0)
  );
  const totalAviation = (Object.values(analytics.aviation_by_alert) as number[]).reduce(
    (sum, n) => sum + n,
    0
  );

  return (
    <section
      aria-label="Visualisasi Data Live CAP v1.2 VEN dan VONA"
      className="space-y-6"
    >
      {/* PART A: VISUALIZATION BENTO GRID (3 LIVE DATA CHARTS) */}
      <div className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800/70">
                <Radio className="h-3 w-3" />
                Live CAP v1.2 XML Feed
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                Diperbarui PVMBG {formatWibTime(feed.feed_updated_at || feed.fetched_at)}
              </span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight text-[var(--text)]">
              Telemetri Erupsi (VEN) & Peringatan Penerbangan (VONA)
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#C62828]" />
              <span className="text-[var(--text-muted)]">
                VEN (<strong className="text-[var(--text)] tabular-nums">{analytics.totals.ven_count}</strong>)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#EF6C00]" />
              <span className="text-[var(--text-muted)]">
                VONA (<strong className="text-[var(--text)] tabular-nums">{analytics.totals.vona_count}</strong>)
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1 (5 cols): Aktivitas per Gunung Api di Feed CAP */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text)]">
                  Frekuensi Peringatan per Gunung Api
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Proporsi laporan VEN & VONA dari {analytics.totals.total_entries} feed terbaru
                </p>
              </div>
              <Flame className="h-4 w-4 text-[var(--brand)] shrink-0" />
            </div>

            <div className="space-y-3.5">
              {analytics.volcano_activity.slice(0, 6).map((item) => {
                const venPct = (item.ven_count / maxVolcanoAlerts) * 100;
                const vonaPct = (item.vona_count / maxVolcanoAlerts) * 100;
                const aviationMeta = item.latest_aviation_color
                  ? AVIATION_META[item.latest_aviation_color]
                  : null;
                return (
                  <div key={item.volcano_name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-[var(--text)] truncate">
                          G. {item.volcano_name}
                        </span>
                        {aviationMeta && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${aviationMeta.badge}`}
                          >
                            {aviationMeta.label}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
                        {item.ven_count} VEN · {item.vona_count} VONA
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden flex">
                      {item.ven_count > 0 && (
                        <div
                          className="h-full bg-[#C62828] transition-all"
                          style={{ width: `${Math.max(4, venPct)}%` }}
                          title={`${item.ven_count} VEN`}
                        />
                      )}
                      {item.vona_count > 0 && (
                        <div
                          className="h-full bg-[#EF6C00] transition-all"
                          style={{ width: `${Math.max(4, vonaPct)}%` }}
                          title={`${item.vona_count} VONA`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* VONA Aviation Color Breakdown Strip */}
            <div className="pt-4 border-t border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--text-muted)] inline-flex items-center gap-1">
                  <Plane className="h-3.5 w-3.5 text-[var(--brand)]" />
                  Distribusi Kode Warna VONA
                </span>
                <span className="tabular-nums font-bold text-[var(--text)]">
                  {totalAviation} notice
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['RED', 'ORANGE', 'YELLOW', 'GREEN'] as AviationColorCode[]).map((code) => (
                  <div
                    key={code}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-center"
                  >
                    <span
                      className="block h-1.5 w-8 mx-auto rounded-full mb-1.5"
                      style={{ backgroundColor: AVIATION_META[code].hex }}
                    />
                    <span className="block text-sm font-extrabold text-[var(--text)] tabular-nums">
                      {analytics.aviation_by_alert[code] ?? 0}
                    </span>
                    <span className="block text-[10px] font-bold text-[var(--text-muted)]">
                      {code}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chart 2 (4 cols): Telemetri Kolom Abu & Seismograf */}
          <div className="lg:col-span-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text)]">
                  Kolom Abu & Amplitudo Seismograf
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Observasi instrumen CAP VEN/VONA terbaru
                </p>
              </div>
              <Activity className="h-4 w-4 text-[var(--brand)] shrink-0" />
            </div>

            {telemetryItems.length > 0 ? (
              <div className="space-y-3.5">
                {telemetryItems.map((t) => {
                  const ashPct =
                    t.ash_height_m !== null && t.ash_height_m > 0
                      ? Math.max(8, (t.ash_height_m / maxAshHeight) * 100)
                      : 0;
                  const ampPct =
                    t.amplitude_mm !== null && t.amplitude_mm > 0
                      ? Math.max(8, (t.amplitude_mm / maxAmplitude) * 100)
                      : 0;

                  return (
                    <div
                      key={`${t.type}-${t.identifier}`}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[var(--text)] truncate">
                          G. {t.volcano_name}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                          {formatWibTime(t.sent)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-[11px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--text-muted)]">Kolom abu</span>
                            <span className="font-bold text-[var(--text)] tabular-nums">
                              {t.ash_height_m !== null && t.ash_height_m > 0
                                ? `${t.ash_height_m.toLocaleString('id-ID')} m`
                                : 'Tertutup kabut'}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#EF6C00]"
                              style={{ width: `${ashPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--text-muted)]">Seismik</span>
                            <span className="font-bold text-[var(--text)] tabular-nums">
                              {t.amplitude_mm !== null ? `${t.amplitude_mm} mm` : '-'}
                              {t.duration_s !== null ? ` · ${Math.round(t.duration_s)} dtk` : ''}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--brand)]"
                              style={{ width: `${ampPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Belum ada parameter numerik abu atau seismograf pada entri CAP saat ini.
              </p>
            )}
          </div>

          {/* Chart 3 (3 cols): Kompas Arah Sebaran Abu */}
          <div className="lg:col-span-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text)]">
                  Arah Sebaran Abu
                </h3>
                <p className="text-xs text-[var(--text-muted)]">Kompas angin vulkanik</p>
              </div>
              <Wind className="h-4 w-4 text-[var(--brand)] shrink-0" />
            </div>

            <AshCompassRose counts={analytics.ash_direction_counts} />

            <div className="pt-3 border-t border-[var(--border)] flex flex-wrap gap-1.5">
              {COMPASS_AXES.filter((a) => (analytics.ash_direction_counts[a.key] ?? 0) > 0).map(
                (a) => (
                  <span
                    key={a.key}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] tabular-nums"
                  >
                    {a.key}: {analytics.ash_direction_counts[a.key]}
                  </span>
                )
              )}
              {COMPASS_AXES.every((a) => (analytics.ash_direction_counts[a.key] ?? 0) === 0) && (
                <span className="text-[11px] text-[var(--text-muted)]">
                  Arah angin akan muncul saat pengamatan visual abu tersedia.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PART B: INTERACTIVE LIVE CAP ALERT STREAM */}
      <div className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-extrabold text-[var(--text)]">
              Aliran Peringatan CAP v1.2 Terbaru ({filteredAlerts.length})
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Klik baris peringatan untuk melihat detail parameter seismograf, tinggi abu, dan instruksi resmi PVMBG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Semua (${alerts.length})` },
                { id: 'ven', label: `Letusan VEN (${analytics.totals.ven_count})` },
                { id: 'vona', label: `Penerbangan VONA (${analytics.totals.vona_count})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold border transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                    : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--brand)]'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {uniqueVolcanoNames.length > 1 && (
              <select
                aria-label="Filter gunung api pada feed CAP"
                value={volcanoFilter}
                onChange={(e) => setVolcanoFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              >
                <option value="all">Semua Gunung ({uniqueVolcanoNames.length})</option>
                {uniqueVolcanoNames.map((name) => (
                  <option key={name} value={name}>
                    G. {name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {filteredAlerts.slice(0, 12).map((entry) => {
            const key = `${entry.type}:${entry.identifier}`;
            const isExpanded = expandedKey === key;
            const detail = entry.detail ?? onDemandDetails[key] ?? null;
            const isLoadingThis = loadingDetailKey === key;
            const aviationMeta = entry.aviation_color_code
              ? AVIATION_META[entry.aviation_color_code]
              : detail?.aviation_color_code
              ? AVIATION_META[detail.aviation_color_code]
              : null;

            return (
              <div key={entry.urn} className="bg-[var(--surface)]">
                <button
                  type="button"
                  onClick={() => handleToggleAlert(entry)}
                  aria-expanded={isExpanded}
                  className="w-full text-left px-6 py-4 hover:bg-[var(--surface-subtle)]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`mt-0.5 shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider ${
                        entry.type === 'ven'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                          : 'bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800'
                      }`}
                    >
                      {entry.type === 'ven' ? 'VEN' : 'VONA'}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--text)]">
                          G. {entry.volcano_name}
                        </span>
                        {aviationMeta && (
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${aviationMeta.badge}`}
                          >
                            VONA {aviationMeta.label}
                          </span>
                        )}
                        {entry.alert_level && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text)]">
                            {entry.alert_level}
                          </span>
                        )}
                        {detail?.ash_height_m !== null && detail?.ash_height_m !== undefined && detail.ash_height_m > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                            <CloudFog className="h-3.5 w-3.5" />
                            ±{detail.ash_height_m} m
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                        {entry.summary || entry.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-12 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-xs font-bold text-[var(--text)] tabular-nums whitespace-nowrap">
                        {formatWibTime(entry.updated_at)}
                      </span>
                      <span className="block text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        {formatRelativeMinutes(entry.updated_at)}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-5 pt-2 bg-[var(--surface-subtle)]/40 border-t border-[var(--border)] space-y-4">
                    {isLoadingThis ? (
                      <div className="h-20 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
                    ) : detail ? (
                      <>
                        {/* Telemetry chips */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
                            <span className="block text-[11px] text-[var(--text-muted)]">Tinggi Kolom Abu</span>
                            <span className="font-extrabold text-[var(--text)] tabular-nums">
                              {detail.ash_height_m !== null && detail.ash_height_m > 0
                                ? `${detail.ash_height_m.toLocaleString('id-ID')} m di atas puncak`
                                : 'Tidak teramati / kabut'}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
                            <span className="block text-[11px] text-[var(--text-muted)]">Warna & Arah Abu</span>
                            <span className="font-extrabold text-[var(--text)]">
                              {[detail.ash_color, detail.ash_intensity, detail.ash_direction]
                                .filter(Boolean)
                                .join(' · ') || '-'}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
                            <span className="block text-[11px] text-[var(--text-muted)]">Seismograf</span>
                            <span className="font-extrabold text-[var(--text)] tabular-nums">
                              {detail.amplitude_mm !== null ? `${detail.amplitude_mm} mm` : '-'}
                              {detail.duration_s !== null ? ` / ${detail.duration_s} dtk` : ''}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
                            <span className="block text-[11px] text-[var(--text-muted)]">Wilayah & ID</span>
                            <span className="font-extrabold text-[var(--text)] truncate block">
                              {detail.area_desc || detail.identifier}
                            </span>
                          </div>
                        </div>

                        {detail.description && (
                          <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                            {detail.description}
                          </p>
                        )}

                        {detail.instructions.length > 0 && (
                          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-2">
                            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand)]">
                              Rekomendasi Resmi PVMBG (CAP Instruction)
                            </p>
                            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[var(--text)] leading-relaxed">
                              {detail.instructions.slice(0, 4).map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-[var(--text-muted)] font-mono">
                            ID: {detail.identifier}
                            {detail.smithsonian_id ? ` · Smithsonian #${detail.smithsonian_id}` : ''}
                          </span>
                          {detail.web && (
                            <a
                              href={detail.web}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] hover:underline"
                            >
                              <span>Buka Laporan Asli MAGMA</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">
                        {entry.summary || 'Detail tambahan belum tersedia.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {filteredAlerts.length === 0 && (
            <div className="p-8 text-center text-sm text-[var(--text-muted)]">
              Tidak ada peringatan CAP yang cocok dengan filter yang dipilih.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
