'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Navigation, ShieldAlert } from 'lucide-react';
import { formatWibTime } from '@/lib/geo';
import type {
  AviationColorCode,
  CapFeedPayload,
  LocationAwarenessData,
  Volcano,
} from '@/lib/types';

function smoothSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/* ============================================================================
 * 1. ROW 1 RIGHT — Telemetri Erupsi Live (Multi-line chart, max 6 points)
 * ========================================================================== */
export function EruptionTelemetryLineCard({
  capFeed,
  loading,
}: {
  capFeed: CapFeedPayload | null;
  loading: boolean;
}) {
  const telemetry = useMemo(() => {
    const raw = capFeed?.analytics?.eruption_telemetry ?? [];
    return [...raw].slice(0, 6).reverse();
  }, [capFeed]);

  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (loading && telemetry.length === 0) {
    return (
      <div className="tb-card p-6 h-full flex flex-col justify-between gap-4">
        <div className="h-6 w-48 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
        <div className="h-44 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      </div>
    );
  }

  const width = 460;
  const height = 188;
  const padL = 36;
  const padR = 20;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const series = telemetry;
  const maxVal = Math.max(
    100,
    ...series.flatMap((t) => [
      Math.round((t.ash_height_m ?? 0) / 5),
      Math.round((t.amplitude_mm ?? 0) * 4),
      Math.round(t.duration_s ?? 0),
    ])
  );

  const toX = (i: number) =>
    series.length <= 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW;
  const toY = (val: number) => padT + plotH - Math.min(1, Math.max(0, val / maxVal)) * plotH;

  const ashPts = series.map((t, i) => ({ x: toX(i), y: toY((t.ash_height_m ?? 0) / 5) }));
  const ampPts = series.map((t, i) => ({ x: toX(i), y: toY((t.amplitude_mm ?? 0) * 4) }));
  const durPts = series.map((t, i) => ({ x: toX(i), y: toY(t.duration_s ?? 0) }));

  const peakIdx = useMemo(() => {
    if (series.length === 0) return -1;
    let best = 0;
    let bestScore = -1;
    series.forEach((t, idx) => {
      const score = (t.ash_height_m ?? 0) / 5 + (t.amplitude_mm ?? 0) * 4;
      if (score > bestScore) {
        bestScore = score;
        best = idx;
      }
    });
    return best;
  }, [series]);

  const highlightIdx = activeIdx !== null && activeIdx < series.length ? activeIdx : peakIdx;
  const highlighted = highlightIdx >= 0 ? series[highlightIdx] : null;

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
            Telemetri Erupsi
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Abu, amplitudo &amp; durasi CAP
          </p>
        </div>
        {highlighted && (
          <span className="whitespace-nowrap shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-[8px] bg-[#FDF2F2] dark:bg-rose-950/60 border border-[#F5D0D0] dark:border-rose-900 text-[#C62828] dark:text-rose-200 tabular-nums">
            G. {highlighted.volcano_name} · {highlighted.amplitude_mm ?? 0} mm
          </span>
        )}
      </div>

      {series.length > 0 ? (
        <div className="w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[185px]"
            role="img"
            aria-label="Grafik garis telemetri erupsi CAP live"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
              const y = padT + plotH * (1 - frac);
              const label = Math.round(maxVal * frac);
              return (
                <g key={idx}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--border)"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {highlightIdx >= 0 && ampPts[highlightIdx] && (
              <line
                x1={ampPts[highlightIdx].x}
                x2={ampPts[highlightIdx].x}
                y1={padT}
                y2={padT + plotH}
                stroke="#C62828"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.55"
              />
            )}

            <path
              d={smoothSvgPath(ashPts)}
              fill="none"
              stroke="#EF6C00"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={smoothSvgPath(durPts)}
              fill="none"
              stroke="#1F5F5B"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={smoothSvgPath(ampPts)}
              fill="none"
              stroke="#C62828"
              strokeWidth="2.6"
              strokeLinecap="round"
            />

            {series.map((t, i) => (
              <g key={`${t.identifier}-${i}`}>
                <text
                  x={toX(i)}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={i === highlightIdx ? 'var(--text)' : 'var(--text-muted)'}
                  fontWeight={i === highlightIdx ? '700' : '500'}
                >
                  {formatWibTime(t.sent).replace(' WIB', '')}
                </text>
                {i === highlightIdx && ampPts[i] && (
                  <circle
                    cx={ampPts[i].x}
                    cy={ampPts[i].y}
                    r="5"
                    fill="#C62828"
                    stroke="var(--surface)"
                    strokeWidth="2.5"
                  />
                )}
                <rect
                  x={toX(i) - 22}
                  y={padT}
                  width="44"
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => setActiveIdx(i)}
                />
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <div className="h-[185px] flex items-center justify-center text-xs text-[var(--text-muted)]">
          Menunggu observasi telemetri CAP PVMBG.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EF6C00]" />
          <span>Kolom Abu</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#C62828]" />
          <span>Amplitudo</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1F5F5B]" />
          <span>Durasi</span>
        </span>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. ROW 2 LEFT — Aktivitas VEN vs VONA (Grouped Bars, max 5 volcanoes)
 * ========================================================================== */
export function VenVonaBarChartCard({
  capFeed,
  volcanoes,
}: {
  capFeed: CapFeedPayload | null;
  volcanoes: Volcano[];
}) {
  const items = useMemo(() => {
    const capItems = capFeed?.analytics?.volcano_activity ?? [];
    if (capItems.length > 0) {
      return capItems.slice(0, 5).map((v) => ({
        label: v.volcano_name.split(' ')[0],
        fullName: v.volcano_name,
        ven: v.ven_count,
        vona: v.vona_count,
      }));
    }
    return volcanoes.slice(0, 5).map((v) => ({
      label: v.name.replace(/^Gunung\s+/i, '').split(' ')[0],
      fullName: v.name,
      ven: v.level >= 3 ? v.level : 1,
      vona: v.vona_code === 'RED' ? 4 : v.vona_code === 'ORANGE' ? 3 : 1,
    }));
  }, [capFeed, volcanoes]);

  const maxCount = Math.max(4, ...items.flatMap((i) => [i.ven, i.vona]));
  const yTicks = [
    maxCount,
    Math.round(maxCount * 0.75),
    Math.round(maxCount * 0.5),
    Math.round(maxCount * 0.25),
    0,
  ];

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
            Aktivitas VEN vs VONA
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Jumlah laporan per gunung aktif
          </p>
        </div>
        <span className="whitespace-nowrap shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)]">
          CAP Live
        </span>
      </div>

      <div className="relative pt-2">
        <div className="flex gap-3">
          <div className="flex flex-col justify-between text-[10px] text-[var(--text-muted)] tabular-nums h-[176px] pb-7 text-right w-6 shrink-0">
            {yTicks.map((tick, idx) => (
              <span key={idx}>{tick}</span>
            ))}
          </div>

          <div className="flex-1 relative">
            <div className="absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between pointer-events-none">
              {yTicks.map((_, idx) => (
                <div key={idx} className="w-full border-t border-[var(--border)]" />
              ))}
            </div>

            <div className="relative h-[176px] grid grid-flow-col auto-cols-fr gap-3 items-end pb-7">
              {items.map((item) => {
                const venH = item.ven > 0 ? Math.max(10, (item.ven / maxCount) * 142) : 3;
                const vonaH = item.vona > 0 ? Math.max(10, (item.vona / maxCount) * 142) : 3;
                return (
                  <div
                    key={item.fullName}
                    className="flex flex-col items-center justify-end h-full group"
                    title={`G. ${item.fullName}: ${item.ven} VEN, ${item.vona} VONA`}
                  >
                    <div className="flex items-end gap-1.5 h-[146px]">
                      <div
                        className="w-3.5 rounded-t-[4px] bg-[#1F5F5B] transition-opacity group-hover:opacity-85"
                        style={{ height: `${venH}px` }}
                      />
                      <div
                        className="w-3.5 rounded-t-[4px] bg-[#EF6C00] transition-opacity group-hover:opacity-85"
                        style={{ height: `${vonaH}px` }}
                      />
                    </div>
                    <span className="mt-2 text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1F5F5B]" />
          <span>Letusan (VEN)</span>
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EF6C00]" />
          <span>Abu (VONA)</span>
        </span>
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. ROW 2 MIDDLE — Profil 4 Zona KRB (Dual smooth area chart)
 * ========================================================================== */
function domainRiskScore(levelText: string | null | undefined, numericLevel?: number | null): number {
  if (typeof numericLevel === 'number' && numericLevel > 0) return Math.min(3, numericLevel);
  const s = (levelText ?? '').toLowerCase();
  if (!s) return 0.25;
  if (s.includes('tinggi')) return 3;
  if (s.includes('menengah') || s.includes('sedang')) return 2;
  if (s.includes('rendah')) return 1;
  return 1.5;
}

export function LocationRiskAreaCard({
  locationAwareness,
  loading,
}: {
  locationAwareness: LocationAwarenessData | null;
  loading: boolean;
}) {
  const hazards = locationAwareness?.hazards;
  const scores = useMemo(() => {
    const vScore = hazards?.volcano ? domainRiskScore(null, hazards.volcano.krb_level) : 0.2;
    const gScore = hazards?.ground_movement ? domainRiskScore(hazards.ground_movement.level) : 0.2;
    const eScore = hazards?.earthquake ? domainRiskScore(hazards.earthquake.class) : 0.2;
    const tScore = hazards?.tsunami ? domainRiskScore(hazards.tsunami.level) : 0.2;
    return [
      { label: 'Gunung', current: vScore, baseline: 1.5, active: Boolean(hazards?.volcano) },
      { label: 'Longsor', current: gScore, baseline: 1.4, active: Boolean(hazards?.ground_movement) },
      { label: 'Gempa', current: eScore, baseline: 1.6, active: Boolean(hazards?.earthquake) },
      { label: 'Tsunami', current: tScore, baseline: 1.0, active: Boolean(hazards?.tsunami) },
    ];
  }, [hazards]);

  const width = 340;
  const height = 150;
  const padX = 28;
  const padT = 16;
  const padB = 26;
  const plotW = width - padX * 2;
  const plotH = height - padT - padB;

  const toX = (i: number) => padX + (i / (scores.length - 1)) * plotW;
  const toY = (val: number) => padT + plotH - (val / 3.2) * plotH;

  const currentPts = scores.map((s, i) => ({ x: toX(i), y: toY(s.current) }));
  const basePts = scores.map((s, i) => ({ x: toX(i), y: toY(s.baseline) }));

  const currentLine = smoothSvgPath(currentPts);
  const currentArea = `${currentLine} L ${currentPts[currentPts.length - 1].x} ${padT + plotH} L ${currentPts[0].x} ${padT + plotH} Z`;
  const baseLine = smoothSvgPath(basePts);
  const baseArea = `${baseLine} L ${basePts[basePts.length - 1].x} ${padT + plotH} L ${basePts[0].x} ${padT + plotH} Z`;

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-3">
      <div>
        <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
          Profil 4 Zona KRB
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          {locationAwareness?.region?.kab_kota
            ? `${locationAwareness.region.kab_kota}, ${locationAwareness.region.provinsi}`
            : loading
            ? 'Memeriksa poligon PVMBG...'
            : 'Geospatial API PVMBG'}
        </p>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[150px]"
          role="img"
          aria-label="Profil risiko 4 zona KRB lokasi pengguna"
        >
          <defs>
            <linearGradient id="krbCurrentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1F5F5B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1F5F5B" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="krbBaseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5FA8A3" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#5FA8A3" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <path d={baseArea} fill="url(#krbBaseGrad)" />
          <path d={baseLine} fill="none" stroke="#5FA8A3" strokeWidth="2.2" />

          <path d={currentArea} fill="url(#krbCurrentGrad)" />
          <path d={currentLine} fill="none" stroke="#1F5F5B" strokeWidth="2.5" />

          {scores.map((s, i) => (
            <g key={s.label}>
              <circle cx={basePts[i].x} cy={basePts[i].y} r="3.2" fill="#5FA8A3" />
              <circle
                cx={currentPts[i].x}
                cy={currentPts[i].y}
                r="4"
                fill="#1F5F5B"
                stroke="var(--surface)"
                strokeWidth="1.5"
              />
              <text
                x={toX(i)}
                y={height - 5}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill={s.active ? 'var(--text)' : 'var(--text-muted)'}
              >
                {s.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="pt-3 border-t border-[var(--border)] grid grid-cols-2 divide-x divide-[var(--border)] text-center">
        <div className="px-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#1F5F5B]" />
            <span>Zona Aktif</span>
          </p>
          <p className="text-sm font-bold text-[var(--text)] tabular-nums mt-0.5 whitespace-nowrap">
            {locationAwareness?.available
              ? `${locationAwareness.risk_summary.active_zones_count} / 4 KRB`
              : '-'}
          </p>
        </div>
        <div className="px-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#5FA8A3]" />
            <span>Risiko</span>
          </p>
          <p className="text-sm font-bold text-[var(--text)] capitalize mt-0.5 whitespace-nowrap">
            {locationAwareness?.available
              ? locationAwareness.risk_summary.highest_risk.replace('_', ' ')
              : '-'}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. ROW 2 RIGHT — Radius vs Jarak (max 4 volcanoes so labels never collide)
 * ========================================================================== */
export function RadiusVsDistanceCard({ volcanoes }: { volcanoes: Volcano[] }) {
  const nearestList = volcanoes.slice(0, 4);
  const nearest = nearestList[0];
  const maxKm = Math.max(
    15,
    ...nearestList.flatMap((v) => [v.danger_radius_km, Math.min(v.distance_km ?? 20, 120)])
  );

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-4">
      <div>
        <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
          Radius vs Jarak
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Radius PVMBG vs jarak Anda
        </p>
      </div>

      <div className="h-[118px] grid grid-cols-4 gap-2 items-end pt-2">
        {nearestList.map((v) => {
          const shortName = v.name.replace(/^Gunung\s+/i, '').split(' ')[0];
          const radH = Math.max(12, (v.danger_radius_km / maxKm) * 84);
          const distClamped = Math.min(v.distance_km ?? 25, 120);
          const distH = Math.max(14, (distClamped / maxKm) * 84);
          return (
            <div
              key={v.slug}
              className="flex flex-col items-center justify-end h-full"
              title={`${v.name} — Radius: ${v.danger_radius_km} km, Jarak: ${v.distance_km ?? '-'} km`}
            >
              <div className="flex items-end gap-1 h-[88px]">
                <div
                  className="w-2.5 rounded-t-[4px] bg-[#EF6C00]"
                  style={{ height: `${radH}px` }}
                />
                <div
                  className="w-2.5 rounded-t-[4px] bg-[#1F5F5B]"
                  style={{ height: `${distH}px` }}
                />
              </div>
              <span className="mt-2 text-[10px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                {shortName}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-[10px] bg-[#FFF5EB] dark:bg-amber-950/50 text-[#EF6C00] flex items-center justify-center shrink-0">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text)] leading-tight">
                Radius Bahaya
              </p>
              <p className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
                {nearest ? nearest.name.replace(/^Gunung\s+/i, 'G. ') : 'PVMBG'}
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-[#EF6C00] tabular-nums shrink-0 whitespace-nowrap">
            {nearest ? `${nearest.danger_radius_km} km` : '-'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-[10px] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <Navigation className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text)] leading-tight">
                Jarak Anda
              </p>
              <p className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
                {nearest ? nearest.level_label : 'Koordinat'}
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-[var(--brand)] tabular-nums shrink-0 whitespace-nowrap">
            {nearest?.distance_km !== undefined ? `${nearest.distance_km} km` : '-'}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. ROW 3 LEFT — Status Gunung Api (Clean table with zero clipping)
 * ========================================================================== */
function volcanoLevelTheme(level: number) {
  if (level >= 4) {
    return { track: '#FAD4D4', fill: '#C62828', pillBg: '#FDF2F2', pillBorder: '#C62828', pillText: '#C62828' };
  }
  if (level === 3) {
    return { track: '#FFE0C2', fill: '#EF6C00', pillBg: '#FFF5EB', pillBorder: '#EF6C00', pillText: '#C45500' };
  }
  if (level === 2) {
    return { track: '#FDEBC8', fill: '#D97706', pillBg: '#FEF7E6', pillBorder: '#D97706', pillText: '#B45309' };
  }
  return { track: '#C8E6C9', fill: '#2E7D32', pillBg: '#EDF7EE', pillBorder: '#2E7D32', pillText: '#2E7D32' };
}

export function VolcanoStatusTableCard({ volcanoes }: { volcanoes: Volcano[] }) {
  const rows = volcanoes.slice(0, 5);

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
            Status Gunung Api
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Terdekat · sinkron CAP PVMBG
          </p>
        </div>
        <Link
          href="/peta"
          className="text-xs font-semibold text-[var(--brand)] hover:underline whitespace-nowrap shrink-0"
        >
          Semua ({volcanoes.length}) ›
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-[12px] font-medium text-[var(--text-muted)]">
              <th className="pb-2.5 pr-3 font-medium whitespace-nowrap">#</th>
              <th className="pb-2.5 pr-3 font-medium whitespace-nowrap">Gunung</th>
              <th className="pb-2.5 pr-4 font-medium whitespace-nowrap">Level</th>
              <th className="pb-2.5 text-right font-medium whitespace-nowrap">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((v, idx) => {
              const theme = volcanoLevelTheme(v.level);
              const progressPct = Math.min(100, Math.max(25, (v.level / 4) * 100));
              const shortName = v.name.replace(/^Gunung\s+/i, 'G. ');
              return (
                <tr key={v.slug} className="group hover:bg-[var(--surface-subtle)]/60 transition-colors">
                  <td className="py-3 pr-3 text-xs font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <Link
                      href={`/gunung/${v.slug}`}
                      className="font-medium text-[13px] text-[var(--text)] group-hover:text-[var(--brand)] transition-colors block"
                    >
                      {shortName}
                    </Link>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {v.distance_km !== undefined ? `${v.distance_km} km` : v.province}
                    </span>
                  </td>
                  <td className="py-3 pr-4 min-w-[90px]">
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: theme.track }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${progressPct}%`, backgroundColor: theme.fill }}
                      />
                    </div>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/gunung/${v.slug}`}
                      className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-[8px] border transition-opacity hover:opacity-85"
                      style={{
                        backgroundColor: theme.pillBg,
                        borderColor: theme.pillBorder,
                        color: theme.pillText,
                      }}
                    >
                      {v.level_label}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. ROW 3 RIGHT — VONA & Arah Abu (Stacked bars, crisp 4-column spacing)
 * ========================================================================== */
const VONA_ORDER: { code: AviationColorCode; short: string }[] = [
  { code: 'RED', short: 'RED' },
  { code: 'ORANGE', short: 'ORG' },
  { code: 'YELLOW', short: 'YLW' },
  { code: 'GREEN', short: 'GRN' },
];

export function VonaAshStackedCard({ capFeed }: { capFeed: CapFeedPayload | null }) {
  const analytics = capFeed?.analytics;
  const byAlert = analytics?.aviation_by_alert ?? { RED: 0, ORANGE: 0, YELLOW: 0, GREEN: 0 };

  const bars = VONA_ORDER.map((item) => ({
    label: item.short,
    topVal: byAlert[item.code] ?? 0,
    bottomVal: analytics?.aviation_by_volcano?.[item.code] ?? 0,
  }));

  const maxTotal = Math.max(4, ...bars.map((b) => b.topVal + b.bottomVal));

  return (
    <section className="tb-card p-6 h-full flex flex-col justify-between gap-4">
      <div>
        <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
          Kode VONA
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Peringatan penerbangan CAP
        </p>
      </div>

      <div className="h-[152px] grid grid-cols-4 gap-3 items-end pt-3">
        {bars.map((bar) => {
          const total = bar.topVal + bar.bottomVal;
          const totalPx = total > 0 ? Math.max(24, (total / maxTotal) * 114) : 12;
          const bottomRatio = total > 0 ? bar.bottomVal / total : 0.45;
          const bottomPx = Math.max(6, Math.round(totalPx * bottomRatio));
          const topPx = Math.max(6, totalPx - bottomPx);
          return (
            <div
              key={bar.label}
              className="flex flex-col items-center justify-end h-full"
              title={`${bar.label}: ${bar.topVal} alert / ${bar.bottomVal} gunung`}
            >
              <div className="w-4 rounded-[4px] overflow-hidden flex flex-col justify-end">
                <div className="w-full bg-[#1F5F5B]" style={{ height: `${topPx}px` }} />
                <div className="w-full bg-[#EF6C00]" style={{ height: `${bottomPx}px` }} />
              </div>
              <span className="mt-2 text-[11px] font-semibold text-[var(--text-muted)] whitespace-nowrap">
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-[var(--border)] grid grid-cols-2 divide-x divide-[var(--border)] text-center">
        <div className="px-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#1F5F5B]" />
            <span>VEN</span>
          </p>
          <p className="text-base font-bold text-[var(--text)] tabular-nums mt-0.5">
            {analytics?.totals?.ven_count ?? 0}
          </p>
        </div>
        <div className="px-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#EF6C00]" />
            <span>VONA</span>
          </p>
          <p className="text-base font-bold text-[var(--text)] tabular-nums mt-0.5">
            {analytics?.totals?.vona_count ?? 0}
          </p>
        </div>
      </div>
    </section>
  );
}
