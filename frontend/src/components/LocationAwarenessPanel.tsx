'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  Compass,
  Flame,
  Info,
  Layers,
  MapPin,
  MountainSnow,
  ShieldCheck,
  Waves,
} from 'lucide-react';
import type { LocationAwarenessData } from '@/lib/types';
import { formatWibTime } from '@/lib/geo';

interface LocationAwarenessPanelProps {
  data: LocationAwarenessData | null;
  loading: boolean;
  locationLabel?: string;
}

function riskBadgeStyle(level: string | null | undefined): {
  bg: string;
  text: string;
  bar: string;
  segments: number;
  label: string;
} {
  const normalized = (level ?? '').toLowerCase();
  if (normalized.includes('tinggi') || normalized.includes('krb iii') || normalized === '3') {
    return {
      bg: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70',
      text: 'text-rose-800 dark:text-rose-200',
      bar: '#C62828',
      segments: 3,
      label: 'Tinggi',
    };
  }
  if (normalized.includes('menengah') || normalized.includes('sedang') || normalized.includes('krb ii') || normalized === '2') {
    return {
      bg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70',
      text: 'text-amber-900 dark:text-amber-200',
      bar: '#EF6C00',
      segments: 2,
      label: 'Menengah',
    };
  }
  if (normalized.includes('rendah') || normalized.includes('krb i') || normalized === '1') {
    return {
      bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70',
      text: 'text-emerald-800 dark:text-emerald-200',
      bar: '#2E7D32',
      segments: 1,
      label: 'Rendah',
    };
  }
  return {
    bg: 'bg-[var(--surface-subtle)] border-[var(--border)]',
    text: 'text-[var(--text-muted)]',
    bar: '#64748B',
    segments: 0,
    label: 'Di luar zona',
  };
}

function extractMmiRange(description: string | null | undefined): string | null {
  if (!description) return null;
  const match = description.match(/([IVX]+\s*[-–]\s*[IVX]+\s*MMI|[<>]?\s*[IVX]+\s*MMI)/i);
  return match ? match[1].replace(/\s+/g, ' ').toUpperCase() : null;
}

function RiskMeter({ segments, color }: { segments: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {[1, 2, 3].map((step) => (
        <span
          key={step}
          className="h-1.5 w-6 rounded-full transition-colors"
          style={{
            backgroundColor: step <= segments ? color : 'var(--border)',
          }}
        />
      ))}
    </div>
  );
}

export function LocationAwarenessPanel({
  data,
  loading,
  locationLabel,
}: LocationAwarenessPanelProps) {
  if (loading && !data) {
    return (
      <section className="tb-card p-6 sm:p-7 space-y-5" aria-busy="true">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-5 w-64 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
            <div className="h-4 w-80 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
          </div>
          <div className="h-8 w-44 rounded-full bg-[var(--surface-subtle)] animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-40 rounded-2xl bg-[var(--surface-subtle)] animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (!data || !data.available) {
    return (
      <section className="tb-card p-6 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-muted)] flex items-center justify-center">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[var(--text)]">
                Analisis Zona Bahaya Geologi (Point-in-Polygon)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Endpoint Publik PVMBG: <code className="font-mono">/api/public/geohazard/my-location</code>
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)]">
            Tidak tersedia
          </span>
        </div>
        <p className="text-sm text-[var(--text-muted)]">
          {data?.error || 'Pilih lokasi dalam wilayah Indonesia atau aktifkan koneksi untuk memuat profil 4 zona bahaya geologi PVMBG.'}
        </p>
      </section>
    );
  }

  const { region, hazards, risk_summary, coordinates } = data;
  const volcanoStyle = hazards.volcano
    ? riskBadgeStyle(String(hazards.volcano.krb_level ?? 1))
    : riskBadgeStyle(null);
  const landslideStyle = riskBadgeStyle(hazards.ground_movement?.level);
  const earthquakeStyle = riskBadgeStyle(hazards.earthquake?.class);
  const tsunamiStyle = riskBadgeStyle(hazards.tsunami?.level);
  const mmiRange = extractMmiRange(hazards.earthquake?.mmi_description);

  const overallTone =
    risk_summary.highest_risk === 'tinggi'
      ? { label: 'Zona Risiko Tinggi', color: '#C62828', bg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800' }
      : risk_summary.highest_risk === 'menengah'
      ? { label: 'Zona Risiko Menengah', color: '#EF6C00', bg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800' }
      : risk_summary.highest_risk === 'rendah'
      ? { label: 'Zona Risiko Rendah', color: '#2E7D32', bg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800' }
      : { label: 'Di Luar Zona Terpetakan', color: '#1F5F5B', bg: 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand)]/25' };

  return (
    <section
      aria-label="Analisis Geohazard Location Awareness PVMBG"
      className="tb-card overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-6 py-5 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand)]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Live Public Geospatial API
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
            </span>
          </div>
          <h2 className="text-lg font-extrabold tracking-tight text-[var(--text)]">
            Profil 4 Zona Bahaya Geologi di Titik Anda
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--brand)] shrink-0" />
              {region.kab_kota && region.provinsi
                ? `${region.kab_kota}, ${region.provinsi}`
                : locationLabel || 'Indonesia'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Terdeteksi <strong className="text-[var(--text)] tabular-nums">{risk_summary.active_zones_count} dari 4</strong> poligon KRB PVMBG
            </span>
            <span aria-hidden="true">·</span>
            <span>Diperbarui {formatWibTime(data.fetched_at)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border ${overallTone.bg}`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: overallTone.color }}
            />
            {overallTone.label}
          </span>
        </div>
      </div>

      {/* 4-Domain Hazard Matrix */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Domain 1: KRB Gunung Api */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]/50">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <Flame className="h-4 w-4 text-[var(--brand)]" />
                Gunung Api (KRB)
              </span>
              <RiskMeter segments={volcanoStyle.segments} color={volcanoStyle.bar} />
            </div>

            {hazards.volcano ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-[var(--text)]">
                    G. {hazards.volcano.name}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${volcanoStyle.bg} ${volcanoStyle.text}`}
                  >
                    {hazards.volcano.krb_label}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-4">
                  {hazards.volcano.remark || 'Termasuk dalam Kawasan Rawan Bencana Gunung Api PVMBG.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--text)]">Di luar poligon KRB</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Titik koordinat ini tidak berada di dalam poligon Kawasan Rawan Bencana Gunung Api I–III.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Indeks KRB PVMBG</span>
            <span className="font-bold text-[var(--text)] tabular-nums">
              {hazards.volcano?.krb_level ? `Level ${hazards.volcano.krb_level} / 3` : 'Tidak masuk KRB'}
            </span>
          </div>
        </article>

        {/* Domain 2: Gerakan Tanah (Longsor) */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]/50">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <MountainSnow className="h-4 w-4 text-[var(--brand)]" />
                Gerakan Tanah
              </span>
              <RiskMeter segments={landslideStyle.segments} color={landslideStyle.bar} />
            </div>

            {hazards.ground_movement ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-[var(--text)]">
                    Kerentanan {hazards.ground_movement.level}
                  </span>
                  {hazards.ground_movement.zone && (
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]">
                      Zona {hazards.ground_movement.zone}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-4">
                  {hazards.ground_movement.description || 'Zona potensi kerentanan gerakan tanah/longsor PVMBG.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--text)]">Sangat Rendah / Tidak Terpetakan</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Titik koordinat tidak masuk zona kerentanan gerakan tanah signifikan PVMBG.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Wilayah Peta</span>
            <span className="font-bold text-[var(--text)] truncate max-w-[140px]">
              {hazards.ground_movement?.area || region.provinsi || '-'}
            </span>
          </div>
        </article>

        {/* Domain 3: KRB Gempabumi */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]/50">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <Activity className="h-4 w-4 text-[var(--brand)]" />
                Gempabumi (KRB)
              </span>
              <RiskMeter segments={earthquakeStyle.segments} color={earthquakeStyle.bar} />
            </div>

            {hazards.earthquake ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-[var(--text)] leading-snug">
                    {hazards.earthquake.class}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-4">
                  {hazards.earthquake.mmi_description || 'Kawasan rawan guncangan gempabumi PVMBG.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--text)]">Tidak Terpetakan</p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Belum ada kelas KRB Gempabumi pada titik koordinat ini.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Potensi Intensitas</span>
            <span className="font-bold text-[var(--text)] tabular-nums">
              {mmiRange || (hazards.earthquake?.krb_id ? `KRB #${hazards.earthquake.krb_id}` : '-')}
            </span>
          </div>
        </article>

        {/* Domain 4: KRB Tsunami */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]/50">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <Waves className="h-4 w-4 text-[var(--brand)]" />
                Tsunami (Pesisir)
              </span>
              <RiskMeter segments={tsunamiStyle.segments} color={tsunamiStyle.bar} />
            </div>

            {hazards.tsunami ? (
              <div className="space-y-1.5">
                <span
                  className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-md border ${tsunamiStyle.bg} ${tsunamiStyle.text}`}
                >
                  Kerawanan {hazards.tsunami.level || 'Tercatat'}
                </span>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Titik berada di kawasan rawan tsunami pesisir {hazards.tsunami.area || region.kab_kota || ''}. Siapkan rute evakuasi vertikal ke dataran tinggi.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Di luar zona KRB Tsunami</span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Titik koordinat berada di luar poligon kawasan rawan tsunami PVMBG.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Tahun Peta</span>
            <span className="font-bold text-[var(--text)] tabular-nums">
              {hazards.tsunami?.year || 'Peta KRB PVMBG'}
            </span>
          </div>
        </article>
      </div>

      {/* Provisional Volcano Advisory (strictly separated from KRB per PVMBG docs) */}
      {hazards.volcano_advisory && (
        <div className="mx-6 mb-6 rounded-xl border border-dashed border-amber-400 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-amber-950 dark:text-amber-100">
              Catatan Pemodelan Sementara (Bukan KRB Resmi): {hazards.volcano_advisory.name || 'Overlay Pemodelan Gunung Api'}
            </p>
            <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              {hazards.volcano_advisory.remark}
            </p>
          </div>
        </div>
      )}

      {/* Subtle Footer Attribution */}
      <div className="px-6 py-3 bg-[var(--surface-subtle)]/50 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-[var(--brand)]" />
          Data poligon langsung dari PVMBG Geospatial API tanpa autentikasi (<code className="font-mono">{data.endpoint}</code>).
        </span>
        <span className="inline-flex items-center gap-1 font-semibold">
          <Layers className="h-3.5 w-3.5" />
          4 Domain Geohazard
        </span>
      </div>
    </section>
  );
}
