'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Compass,
  Flame,
  Info,
  Layers,
  MapPin,
  MountainSnow,
  ShieldCheck,
  Waves,
  X,
} from 'lucide-react';
import type { LocationAwarenessData } from '@/lib/types';
import { formatWibTime } from '@/lib/geo';

interface LocationAwarenessPanelProps {
  data: LocationAwarenessData | null;
  loading: boolean;
  locationLabel?: string;
}

type DomainKey = 'volcano' | 'ground_movement' | 'earthquake' | 'tsunami';

interface DomainCardItem {
  key: DomainKey;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
  headline: string;
  shortDesc: string;
  fullDesc: string;
  badgeText: string | null;
  footerLabel: string;
  style: {
    bg: string;
    text: string;
    bar: string;
    segments: number;
    label: string;
  };
  metaRows: { label: string; value: string }[];
  safetyTip: string;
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
      bg: 'bg-[#FDF2F2] dark:bg-rose-950/50 border-[#F5D0D0] dark:border-rose-800/70',
      text: 'text-[#C62828] dark:text-rose-200',
      bar: '#C62828',
      segments: 3,
      label: 'Tinggi',
    };
  }
  if (
    normalized.includes('menengah') ||
    normalized.includes('sedang') ||
    normalized.includes('krb ii') ||
    normalized === '2'
  ) {
    return {
      bg: 'bg-[#FFF5EB] dark:bg-amber-950/50 border-[#F7D9B9] dark:border-amber-800/70',
      text: 'text-[#C45500] dark:text-amber-200',
      bar: '#EF6C00',
      segments: 2,
      label: 'Menengah',
    };
  }
  if (normalized.includes('rendah') || normalized.includes('krb i') || normalized === '1') {
    return {
      bg: 'bg-[#EDF7EE] dark:bg-emerald-950/40 border-[#C6E4C9] dark:border-emerald-800/70',
      text: 'text-[#2E7D32] dark:text-emerald-200',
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

function sanitizePvmbgText(text: string | null | undefined): string | null {
  if (!text) return null;
  let cleaned = text.replace(/\s+/g, ' ').trim();
  cleaned = cleaned.replace(/\b(sering terjadi)\s+\1\b/gi, '$1');
  if (cleaned.endsWith('*')) {
    const withoutStar = cleaned.slice(0, -1).trimEnd();
    const lastPeriod = withoutStar.lastIndexOf('.');
    if (lastPeriod >= 20) {
      cleaned = withoutStar.slice(0, lastPeriod + 1).trim();
    } else {
      cleaned = withoutStar.replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '') + '.';
    }
  }
  return cleaned;
}

function RiskMeter({ segments, color }: { segments: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {[1, 2, 3].map((step) => (
        <span
          key={step}
          className="h-1.5 w-5 rounded-full transition-colors"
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
  const [selectedDomain, setSelectedDomain] = useState<DomainKey | null>(null);

  useEffect(() => {
    if (!selectedDomain) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDomain(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDomain]);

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
              className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse"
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
              <h2 className="text-base font-bold text-[var(--text-heading)]">
                Detail 4 Zona Bahaya Lokasi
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
          {data?.error ||
            'Pilih lokasi dalam wilayah Indonesia atau aktifkan koneksi untuk memuat profil 4 zona bahaya geologi PVMBG.'}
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
      ? {
          label: 'Zona Risiko Tinggi',
          color: '#C62828',
          bg: 'bg-[#FDF2F2] dark:bg-rose-950/50 text-[#C62828] dark:text-rose-200 border-[#F5D0D0] dark:border-rose-800',
        }
      : risk_summary.highest_risk === 'menengah'
      ? {
          label: 'Zona Risiko Menengah',
          color: '#EF6C00',
          bg: 'bg-[#FFF5EB] dark:bg-amber-950/50 text-[#C45500] dark:text-amber-200 border-[#F7D9B9] dark:border-amber-800',
        }
      : risk_summary.highest_risk === 'rendah'
      ? {
          label: 'Zona Risiko Rendah',
          color: '#2E7D32',
          bg: 'bg-[#EDF7EE] dark:bg-emerald-950/40 text-[#2E7D32] dark:text-emerald-200 border-[#C6E4C9] dark:border-emerald-800',
        }
      : {
          label: 'Di Luar Zona Terpetakan',
          color: '#1F5F5B',
          bg: 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand)]/25',
        };

  const domainCards: DomainCardItem[] = [
    {
      key: 'volcano',
      title: 'Gunung Api (KRB)',
      Icon: Flame,
      headline: hazards.volcano ? `G. ${hazards.volcano.name}` : 'Di luar poligon KRB',
      shortDesc: hazards.volcano
        ? `Masuk ${hazards.volcano.krb_label} PVMBG.`
        : 'Tidak berada di poligon KRB I–III.',
      fullDesc:
        sanitizePvmbgText(hazards.volcano?.remark) ||
        'Titik koordinat ini tidak berada di dalam poligon Kawasan Rawan Bencana (KRB) Gunung Api I–III yang dipetakan PVMBG. Tetap pantau arah sebaran abu vulkanik saat terjadi erupsi di wilayah sekitar.',
      badgeText: hazards.volcano ? hazards.volcano.krb_label : null,
      footerLabel: hazards.volcano?.krb_level
        ? `Level ${hazards.volcano.krb_level} / 3`
        : 'Tidak masuk KRB',
      style: volcanoStyle,
      metaRows: [
        { label: 'Gunung Api', value: hazards.volcano?.name ? `G. ${hazards.volcano.name}` : 'Tidak ada' },
        { label: 'Indeks KRB', value: hazards.volcano?.krb_level ? `KRB ${hazards.volcano.krb_level} dari 3` : 'Di luar KRB' },
        { label: 'Wilayah', value: region.kab_kota ? `${region.kab_kota}, ${region.provinsi}` : '-' },
      ],
      safetyTip: hazards.volcano
        ? 'Kenali jalur evakuasi menjauhi sektor bukaan kawah dan aliran sungai berhulu puncak, serta siapkan masker abu & kacamata pelindung.'
        : 'Simpan masker pelindung debu vulkanik untuk antisipasi hujan abu dari gunung api aktif terdekat.',
    },
    {
      key: 'ground_movement',
      title: 'Gerakan Tanah',
      Icon: MountainSnow,
      headline: hazards.ground_movement
        ? `Kerentanan ${hazards.ground_movement.level}`
        : 'Tidak Terpetakan',
      shortDesc: hazards.ground_movement
        ? `Zona ${hazards.ground_movement.zone || '-'} · ${hazards.ground_movement.area || region.provinsi || 'PVMBG'}.`
        : 'Di luar zona kerentanan longsor aktif.',
      fullDesc:
        sanitizePvmbgText(hazards.ground_movement?.description) ||
        'Titik koordinat tidak masuk zona kerentanan gerakan tanah signifikan pada peta PVMBG. Tetap waspada pada tebing curam saat curah hujan tinggi.',
      badgeText: hazards.ground_movement?.zone ? `Zona ${hazards.ground_movement.zone}` : null,
      footerLabel: hazards.ground_movement?.area || region.provinsi || 'Aman',
      style: landslideStyle,
      metaRows: [
        { label: 'Tingkat Kerentanan', value: hazards.ground_movement?.level || 'Sangat Rendah / Di luar zona' },
        { label: 'Kode Zona', value: hazards.ground_movement?.zone || '-' },
        { label: 'Wilayah Peta', value: hazards.ground_movement?.area || region.provinsi || '-' },
      ],
      safetyTip:
        'Saat hujan lebat berkepanjangan, perhatikan tanda awal longsor seperti retakan tanah baru, air keruh mendadak, atau pohon/tiang yang miring.',
    },
    {
      key: 'earthquake',
      title: 'Gempabumi (KRB)',
      Icon: Activity,
      headline: hazards.earthquake
        ? hazards.earthquake.class?.replace(/^Kawasan Rawan Bencana\s+/i, '') || 'KRB Gempabumi'
        : 'Tidak Terpetakan',
      shortDesc: hazards.earthquake
        ? mmiRange
          ? `Potensi guncangan skala ${mmiRange}.`
          : 'Termasuk kawasan rawan guncangan.'
        : 'Belum ada kelas KRB di titik ini.',
      fullDesc:
        sanitizePvmbgText(hazards.earthquake?.mmi_description) ||
        'Belum ada kelas Kawasan Rawan Bencana Gempabumi yang tercatat pada titik koordinat ini.',
      badgeText: mmiRange,
      footerLabel: mmiRange || (hazards.earthquake?.krb_id ? `KRB #${hazards.earthquake.krb_id}` : '-'),
      style: earthquakeStyle,
      metaRows: [
        { label: 'Kelas KRB', value: hazards.earthquake?.class || 'Tidak terpetakan' },
        { label: 'Potensi Intensitas', value: mmiRange || '-' },
        { label: 'ID Kelas PVMBG', value: hazards.earthquake?.krb_id || '-' },
      ],
      safetyTip:
        'Amankan lemari/perabot tinggi ke dinding, kenali titik berlindung kokoh (Drop, Cover, Hold On), dan matikan gas bila terjadi guncangan kuat.',
    },
    {
      key: 'tsunami',
      title: 'Tsunami (Pesisir)',
      Icon: Waves,
      headline: hazards.tsunami
        ? `Kerawanan ${hazards.tsunami.level || 'Tercatat'}`
        : 'Di luar zona Tsunami',
      shortDesc: hazards.tsunami
        ? `Zona pesisir ${hazards.tsunami.area || region.kab_kota || ''}.`
        : 'Di luar poligon KRB Tsunami PVMBG.',
      fullDesc: hazards.tsunami
        ? `Titik berada di kawasan rawan tsunami pesisir ${hazards.tsunami.area || region.kab_kota || ''} dengan tingkat kerawanan ${hazards.tsunami.level || 'tercatat'}. Segera siapkan rute evakuasi ke dataran tinggi tanpa menunggu sirine jika terjadi gempa kuat di pesisir.`
        : 'Titik koordinat berada di luar poligon kawasan rawan tsunami pesisir yang dipetakan PVMBG.',
      badgeText: hazards.tsunami?.year ? `Peta ${hazards.tsunami.year}` : null,
      footerLabel: hazards.tsunami?.year || 'Non-Pesisir',
      style: tsunamiStyle,
      metaRows: [
        { label: 'Status Zona', value: hazards.tsunami ? `Kerawanan ${hazards.tsunami.level}` : 'Di luar zona KRB Tsunami' },
        { label: 'Area Pesisir', value: hazards.tsunami?.area || '-' },
        { label: 'Tahun Peta', value: hazards.tsunami?.year || 'Peta KRB PVMBG' },
      ],
      safetyTip: hazards.tsunami
        ? 'Jika merasakan gempa kuat >20 detik atau melihat air laut surut tiba-tiba di pantai, segera bergerak ke tempat tinggi minimal 20–30 meter.'
        : 'Bila bepergian ke wilayah pesisir selatan/barat Indonesia, perhatikan rambu jalur evakuasi tsunami setempat.',
    },
  ];

  const activeDetail = domainCards.find((c) => c.key === selectedDomain) ?? null;

  return (
    <>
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
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-heading)]">
              Detail 4 Zona Bahaya Lokasi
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
                Terdeteksi <strong className="text-[var(--text)] tabular-nums">{risk_summary.active_zones_count} dari 4</strong> poligon KRB
              </span>
              <span aria-hidden="true">·</span>
              <span>Diperbarui {formatWibTime(data.fetched_at)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap ${overallTone.bg}`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: overallTone.color }}
              />
              {overallTone.label}
            </span>
          </div>
        </div>

        {/* Compact 4-Domain Hazard Cards with Detail Button */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {domainCards.map((card) => {
            const Icon = card.Icon;
            return (
              <article
                key={card.key}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--brand)]/50"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] whitespace-nowrap">
                      <Icon className="h-4 w-4 text-[var(--brand)] shrink-0" />
                      {card.title}
                    </span>
                    <RiskMeter segments={card.style.segments} color={card.style.bar} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      {card.key === 'tsunami' && !hazards.tsunami && (
                        <ShieldCheck className="h-4 w-4 text-[#2E7D32] shrink-0" />
                      )}
                      <h3 className="text-[15px] font-bold text-[var(--text)] leading-snug">
                        {card.headline}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {card.shortDesc}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                    {card.footerLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDomain(card.key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-semibold hover:bg-[var(--brand)] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Detail</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Provisional Volcano Advisory */}
        {hazards.volcano_advisory && (
          <div className="mx-6 mb-6 rounded-xl border border-dashed border-amber-400 dark:border-amber-700 bg-[#FFF5EB] dark:bg-amber-950/30 p-4 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-[#EF6C00] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-[var(--text)]">
                Catatan Pemodelan Sementara (Bukan KRB Resmi):{' '}
                {hazards.volcano_advisory.name || 'Overlay Pemodelan Gunung Api'}
              </p>
              <p className="text-[var(--text-muted)] leading-relaxed">
                {hazards.volcano_advisory.remark}
              </p>
            </div>
          </div>
        )}

        {/* Footer Attribution */}
        <div className="px-6 py-3 bg-[var(--surface-subtle)]/60 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-[var(--brand)] shrink-0" />
            Data poligon langsung dari PVMBG Geospatial API (<code className="font-mono">{data.endpoint}</code>).
          </span>
          <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap">
            <Layers className="h-3.5 w-3.5" />
            4 Domain Geohazard
          </span>
        </div>
      </section>

      {/* DETAIL MODAL FOR SELECTED HAZARD DOMAIN */}
      {activeDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="krb-detail-title"
          className="fixed inset-0 z-[1200] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedDomain(null)}
        >
          <div
            className="w-full max-w-lg rounded-[20px] bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                  <activeDetail.Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {activeDetail.title}
                  </p>
                  <h3 id="krb-detail-title" className="text-base font-bold text-[var(--text-heading)]">
                    {activeDetail.headline}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDomain(null)}
                aria-label="Tutup detail"
                className="h-9 w-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Risk Meter Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border ${activeDetail.style.bg} ${activeDetail.style.text}`}
                >
                  Tingkat Risiko: {activeDetail.style.label}
                </span>
                <RiskMeter segments={activeDetail.style.segments} color={activeDetail.style.bar} />
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeDetail.metaRows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] p-3"
                  >
                    <span className="block text-[11px] text-[var(--text-muted)]">{row.label}</span>
                    <span className="block text-xs font-bold text-[var(--text)] mt-0.5">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Full PVMBG Description */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Penjelasan Resmi PVMBG
                </p>
                <p className="text-sm text-[var(--text)] leading-relaxed break-words">
                  {activeDetail.fullDesc}
                </p>
              </div>

              {/* Practical Preparedness Tip */}
              <div className="rounded-xl bg-[var(--brand-soft)]/70 border border-[var(--brand)]/20 p-4 space-y-1">
                <p className="text-xs font-bold text-[var(--brand)]">
                  Saran Kesiapsiagaan SIGAP
                </p>
                <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                  {activeDetail.safetyTip}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]/50 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                Koordinat: {coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDomain(null)}
                className="h-9 px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold hover:bg-[var(--brand-hover)] transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
