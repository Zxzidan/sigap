'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  Mountain,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { fetchVolcanoDetail } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { AIBadge } from '@/components/AIBadge';
import { SourceFooter } from '@/components/SourceFooter';
import { formatWibTime } from '@/lib/geo';
import type { AiSummaryData, Volcano } from '@/lib/types';

export default function VolcanoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { volcanoes, primaryLocation } = useApp();
  const cachedVolcano = volcanoes.find((v) => v.slug === slug) ?? null;

  const [volcano, setVolcano] = useState<Volcano | null>(cachedVolcano);
  const [aiSummary, setAiSummary] = useState<AiSummaryData | null>(null);
  const [showRawReport, setShowRawReport] = useState(false);
  const [loading, setLoading] = useState(!cachedVolcano);

  useEffect(() => {
    let active = true;
    fetchVolcanoDetail(slug, primaryLocation?.lat, primaryLocation?.lng)
      .then((res) => {
        if (!active) return;
        setVolcano(res.data);
        setAiSummary(res.ai_summary);
      })
      .catch(() => {
        if (!active) return;
        if (cachedVolcano) setVolcano(cachedVolcano);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, primaryLocation?.lat, primaryLocation?.lng]);

  if (loading && !volcano) {
    return (
      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <div className="h-10 w-36 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      </div>
    );
  }

  if (!volcano) {
    return (
      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </Link>
        <div className="tb-card p-6 text-center">
          <p className="font-bold">Data gunung api tidak ditemukan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-7">
      <div className="flex items-center justify-between">
        <Link
          href="/beranda"
          className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-2 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Beranda</span>
        </Link>
        <Link
          href={`/peta?focus=${volcano.slug}`}
          className="min-h-[44px] px-3.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] inline-flex items-center gap-1.5 text-sm font-bold"
        >
          <MapPin className="h-4 w-4" />
          <span>Lihat di Peta</span>
        </Link>
      </div>

      {/* Header */}
      <header className="tb-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge level={volcano.level} label={`${volcano.level_roman} · ${volcano.level_label}`} />
          {volcano.vona_code && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)]">
              VONA: {volcano.vona_code}
            </span>
          )}
        </div>
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
            <Mountain className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">{volcano.name}</h1>
            <p className="text-sm text-[var(--text-muted)]">
              {volcano.province}
              {volcano.elevation_m ? ` · ${volcano.elevation_m.toLocaleString('id-ID')} mdpl` : ''}
              {volcano.distance_km !== undefined ? ` · ${volcano.distance_km} km dari Anda` : ''}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Diperbarui: {formatWibTime(volcano.fetched_at || volcano.level_updated_at)} · Radius bahaya PVMBG:{' '}
              <strong>{volcano.danger_radius_km} km</strong>
            </p>
          </div>
        </div>
      </header>

      {/* Ringkasan bahasa awam (AI Guardrail) */}
      <section className="tb-card p-5 space-y-3" aria-labelledby="plain-summary-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="plain-summary-title" className="text-base font-extrabold">
            Ringkasan bahasa awam
          </h2>
          <AIBadge label={aiSummary?.badge} />
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--text)] max-w-[65ch]">
          {aiSummary?.summary || volcano.report_text || 'Belum ada laporan aktivitas terbaru.'}
        </p>

        {/* Collapsible Raw PVMBG Source Text */}
        {volcano.report_text && (
          <div className="border border-[var(--border)] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawReport((v) => !v)}
              aria-expanded={showRawReport}
              className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between text-xs font-bold bg-[var(--surface-subtle)] text-[var(--text)]"
            >
              <span>Tampilkan teks laporan teknis asli MAGMA / PVMBG</span>
              {showRawReport ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showRawReport && (
              <p className="p-3.5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed bg-[var(--surface)]">
                {volcano.report_text}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Rekomendasi resmi PVMBG */}
      <section className="tb-card p-5 space-y-3" aria-labelledby="official-rec-title">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[var(--brand)]" />
          <h2 id="official-rec-title" className="text-base font-extrabold">
            Rekomendasi resmi PVMBG
          </h2>
        </div>
        <ol className="space-y-2.5 list-decimal pl-5 text-sm sm:text-base text-[var(--text)] leading-relaxed">
          {volcano.recommendations.map((rec, idx) => (
            <li key={idx}>{rec}</li>
          ))}
        </ol>
      </section>

      {/* Riwayat Status */}
      {volcano.status_history.length > 0 && (
        <section className="tb-card p-5 space-y-3" aria-labelledby="history-title">
          <h2 id="history-title" className="text-base font-extrabold">
            Riwayat status aktivitas
          </h2>
          <ol className="border-l-2 border-[var(--border)] ml-2 space-y-4 pl-4">
            {volcano.status_history.map((item, idx) => (
              <li key={idx} className="relative">
                <span
                  className="h-3 w-3 rounded-full absolute -left-[23px] top-1.5"
                  style={{ backgroundColor: 'var(--brand)' }}
                />
                <p className="text-xs font-bold text-[var(--text-muted)]">{item.date}</p>
                <p className="text-sm font-bold text-[var(--text)]">
                  Level {item.level} ({item.label})
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">{item.note}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* External MAGMA button */}
      <a
        href={volcano.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="tb-btn w-full text-white text-base"
        style={{ backgroundColor: 'var(--brand)' }}
      >
        <span>Buka halaman resmi di MAGMA Indonesia</span>
        <ExternalLink className="h-4 w-4" />
      </a>

      <SourceFooter
        name="MAGMA Indonesia · PVMBG"
        url={volcano.source_url}
        updatedAt={volcano.fetched_at || volcano.level_updated_at}
      />
    </div>
  );
}
