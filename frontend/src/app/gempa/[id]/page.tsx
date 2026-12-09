'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, ExternalLink, MapPin, Waves } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { fetchEarthquakeDetail } from '@/lib/api';
import { SourceFooter } from '@/components/SourceFooter';
import { formatWibTime } from '@/lib/geo';
import type { Earthquake } from '@/lib/types';

export default function EarthquakeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { earthquakes, primaryLocation } = useApp();
  const cached = earthquakes.find((q) => q.id === id) ?? null;

  const [quake, setQuake] = useState<Earthquake | null>(cached);
  const [guidance, setGuidance] = useState<{ actions: string[]; tsunami_note: string }>({
    actions: [
      'Saat terjadi guncangan: Merunduk, Berlindung di bawah meja kokoh, dan Bertahan.',
      'Setelah guncangan berhenti, keluar menuju lapangan terbuka, jauhi bangunan retak, kaca, dan tiang listrik.',
      'Waspada gempa susulan; periksa kebocoran gas atau listrik sebelum menyalakan api.',
    ],
    tsunami_note:
      'Tetap verifikasi potensi tsunami melalui kanal resmi BMKG & MAGMA Indonesia bila Anda berada di wilayah pesisir.',
  });

  useEffect(() => {
    fetchEarthquakeDetail(id, primaryLocation?.lat, primaryLocation?.lng)
      .then((res) => {
        setQuake(res.data);
        setGuidance(res.guidance);
      })
      .catch(() => {});
  }, [id, primaryLocation?.lat, primaryLocation?.lng]);

  if (!quake) {
    return (
      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand)]">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </Link>
        <div className="tb-card p-6 text-center">Data gempa tidak ditemukan.</div>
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
          href="/peta"
          className="min-h-[44px] px-3.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] inline-flex items-center gap-1.5 text-sm font-bold"
        >
          <MapPin className="h-4 w-4" />
          <span>Lihat di Peta</span>
        </Link>
      </div>

      {/* Magnitude Hero */}
      <header className="tb-card p-5 flex items-center gap-4">
        <div
          className="h-20 w-20 rounded-2xl flex flex-col items-center justify-center shrink-0 text-white"
          style={{ backgroundColor: quake.magnitude >= 5.0 || quake.tsunami_potential ? '#C62828' : '#EF6C00' }}
        >
          <span className="text-xs font-bold uppercase opacity-90">Mag</span>
          <span className="text-2xl font-extrabold">{quake.magnitude.toFixed(1)}</span>
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold text-[var(--text)] leading-snug">{quake.region}</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Waktu: {formatWibTime(quake.time)} · Kedalaman: <strong>{quake.depth_km} km</strong>
          </p>
          {quake.distance_km !== undefined && (
            <p className="text-xs font-bold text-[var(--brand)] mt-1">
              Estimasi jarak {quake.distance_km} km dari lokasi Anda
            </p>
          )}
          {quake.felt_report && (
            <p className="text-xs text-[var(--text-muted)] mt-1">Dirasakan: {quake.felt_report}</p>
          )}
        </div>
      </header>

      {/* Tsunami Note */}
      <section
        className="tb-card p-4 flex items-start gap-3"
        style={{
          backgroundColor: quake.tsunami_potential ? '#FEE2E2' : 'var(--surface)',
          borderColor: quake.tsunami_potential ? '#C62828' : 'var(--border)',
        }}
      >
        <Waves
          className="h-5 w-5 shrink-0 mt-0.5"
          style={{ color: quake.tsunami_potential ? '#C62828' : 'var(--brand)' }}
        />
        <div>
          <h2 className="font-bold text-sm">Catatan Potensi Tsunami</h2>
          <p className="text-sm text-[var(--text)] mt-1 leading-relaxed">{guidance.tsunami_note}</p>
        </div>
      </section>

      {/* What to do */}
      <section className="tb-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[var(--brand)]" />
          <h2 className="text-base font-extrabold">Apa yang perlu dilakukan</h2>
        </div>
        <ol className="space-y-2.5">
          {guidance.actions.map((act, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                {i + 1}
              </span>
              <span className="text-sm sm:text-base leading-snug">{act}</span>
            </li>
          ))}
        </ol>
      </section>

      <a
        href={quake.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="tb-btn w-full text-white text-base"
        style={{ backgroundColor: 'var(--brand)' }}
      >
        <span>Buka detail resmi MAGMA / BMKG</span>
        <ExternalLink className="h-4 w-4" />
      </a>

      <SourceFooter name="MAGMA Indonesia · PVMBG / BMKG" url={quake.source_url} updatedAt={quake.fetched_at || quake.time} />
    </div>
  );
}
