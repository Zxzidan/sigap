'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Navigation,
  Share2,
  Volume2,
  VolumeX,
  Backpack,
} from 'lucide-react';
import type { ActionCardData } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { SourceFooter } from './SourceFooter';
import { ShareModal } from './ShareModal';
import { formatWibTime } from '@/lib/geo';

interface ActionCardProps {
  card: ActionCardData;
  isOffline?: boolean;
}

export function ActionCard({ card, isOffline = false }: ActionCardProps) {
  const [showPrepare, setShowPrepare] = useState(card.is_critical);
  const [shareOpen, setShareOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const borderColor =
    card.level === 4
      ? '#C62828'
      : card.level === 3
      ? '#EF6C00'
      : card.level === 2
      ? '#F9A825'
      : 'var(--border)';

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const speechText = [
      `${card.subject_name}, status ${card.level_label}.`,
      card.headline,
      `Artinya bagi Anda: ${card.meaning}`,
      `Lakukan sekarang: ${card.actions.map((a, i) => `Langkah ${i + 1}: ${a}`).join('. ')}`,
    ].join(' ');

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = 'id-ID';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const shareText = [
    card.is_simulated ? '⚠️ [MODE SIMULASI - UJI COBA]' : null,
    `📍 *Tangguh Bumi — ${card.subject_name} (${card.level_label})*`,
    card.distance_km !== null ? `Jarak: ${card.distance_km} km` : null,
    '',
    `*${card.headline}*`,
    card.meaning,
    '',
    '*Lakukan sekarang:*',
    ...card.actions.map((a, idx) => `${idx + 1}. ${a}`),
    '',
    `Sumber: ${card.source.name} (${formatWibTime(card.source.updated_at)})`,
    card.source.url,
  ]
    .filter((x): x is string => Boolean(x))
    .join('\n');

  const detailHref =
    card.hazard === 'VOLCANO' && card.subject_id !== 'umum' && card.subject_id !== 'normal'
      ? `/gunung/${card.subject_id}`
      : card.hazard === 'EARTHQUAKE'
      ? `/gempa/${card.subject_id}`
      : '/belajar';

  return (
    <>
      <section
        aria-label="Kartu Aksi Utama"
        className="tb-card p-6 sm:p-8 flex-1 flex flex-col justify-between"
        style={{
          borderWidth: card.is_critical ? '2.5px' : '1px',
          borderColor,
        }}
      >
        <div>
        {/* Top Row: StatusBadge + Subject + Distance + TTS button */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge level={card.level} label={card.level_label} />
            <span className="text-sm font-semibold text-[var(--text)]">
              {card.subject_name}
              {card.distance_km !== null && (
                <span className="text-[var(--text-muted)] font-normal"> · {card.distance_km} km</span>
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSpeak}
            aria-label={speaking ? 'Hentikan pembacaan suara' : 'Baca kartu aksi dengan suara'}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5 hover:border-[var(--brand)]"
          >
            {speaking ? <VolumeX className="h-4 w-4 text-rose-600" /> : <Volume2 className="h-4 w-4 text-[var(--brand)]" />}
            <span>{speaking ? 'Berhenti' : 'Baca suara'}</span>
          </button>
        </div>

        {/* Action Headline (H2 20-24px bold) */}
        <h2 className="text-xl sm:text-2xl font-bold leading-snug text-[var(--text)]">
          {isOffline ? `Anda offline. ${card.headline}` : card.headline}
        </h2>

        {/* Artinya bagi Anda */}
        <div className="mt-5 rounded-2xl bg-[var(--surface-subtle)] p-4 sm:p-5 border border-[var(--border)]">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
            Artinya bagi Anda
          </p>
          <p className="text-sm sm:text-base text-[var(--text)] leading-relaxed max-w-[65ch]">
            {card.meaning}
          </p>
        </div>

        {/* Lakukan sekarang (max 3 numbered steps) */}
        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3.5">
            Lakukan sekarang
          </p>
          <ol className="space-y-3.5">
            {card.actions.slice(0, 3).map((action, index) => (
              <li key={index} className="flex items-start gap-3">
                <span
                  className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-white mt-0.5"
                  style={{
                    backgroundColor: card.level === 4 ? '#C62828' : card.level === 3 ? '#EF6C00' : 'var(--brand)',
                  }}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="text-sm sm:text-base text-[var(--text)] leading-snug">{action}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Collapsible Siapkan */}
        {card.prepare.length > 0 && (
          <div className="mt-6 border border-[var(--border)] rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPrepare((v) => !v)}
              aria-expanded={showPrepare}
              className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between text-sm font-semibold bg-[var(--surface-subtle)]/70 text-[var(--text)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Backpack className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                <span>Siapkan ({card.prepare.length} poin sesuai profil keluarga)</span>
              </span>
              {showPrepare ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showPrepare && (
              <ul className="p-4 sm:p-5 space-y-2 text-sm text-[var(--text)] list-disc pl-9 bg-[var(--surface)]">
                {card.prepare.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        </div>

        <div>
        {/* Primary & Secondary CTAs */}
        <div className="mt-7 flex flex-col gap-3">
          <Link
            href={card.primary_cta.href}
            className="tb-btn w-full text-white text-base shadow-sm"
            style={{
              backgroundColor: card.level === 4 ? '#C62828' : 'var(--brand)',
            }}
          >
            <Navigation className="h-5 w-5" aria-hidden="true" />
            <span>{card.primary_cta.label}</span>
          </Link>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="tb-btn border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm hover:bg-[var(--surface-subtle)]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Bagikan</span>
            </button>
            <Link
              href={detailHref}
              className="tb-btn border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm hover:bg-[var(--surface-subtle)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Detail resmi</span>
            </Link>
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--text-muted)]">{card.disclaimer}</p>

        <SourceFooter
          name={card.source.name}
          url={card.source.url}
          updatedAt={card.source.updated_at}
        />
        </div>
      </section>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Bagikan panduan ke keluarga / grup RT"
        text={shareText}
      />
    </>
  );
}
