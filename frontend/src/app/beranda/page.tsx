'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  ClipboardCheck,
  FlaskConical,
  MapPin,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { OnboardingFlow } from '@/components/OnboardingFlow';
import { ActionCard } from '@/components/ActionCard';
import { EarthquakeHazardRow, VolcanoHazardRow } from '@/components/HazardListItem';
import { Logo } from '@/components/Logo';
import { db } from '@/lib/db';
import { buildChecklistForHousehold } from '@/lib/checklist';

export default function BerandaAppPage() {
  const {
    ready,
    profile,
    primaryLocation,
    volcanoes,
    earthquakes,
    actionCard,
    isOffline,
    isRefreshing,
    refreshData,
    triggerSimulation,
  } = useApp();

  const [checkedCount, setCheckedCount] = useState(0);
  const [simulating, setSimulating] = useState(false);

  const checklistTotal = buildChecklistForHousehold(profile.household).length;

  useEffect(() => {
    db.checklist.toArray().then((rows) => {
      setCheckedCount(rows.filter((r) => r.checked).length);
    });
  }, [profile.household]);

  if (!ready) {
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 h-80 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        <div className="lg:col-span-5 h-80 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      </div>
    );
  }

  if (!profile.onboarded) {
    return <OnboardingFlow />;
  }

  const handleQuickSim = async () => {
    setSimulating(true);
    try {
      await triggerSimulation('semeru', 3);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-6">
      {/* Top Location & Action Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/pengaturan#lokasi"
          className="min-h-[52px] px-3.5 py-2 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center gap-3 min-w-0 flex-1 max-w-xl hover:border-[var(--brand)] transition-colors"
        >
          <div className="md:hidden">
            <Logo size={28} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--brand)] shrink-0" />
              <span>Lokasi pantauan aktif</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[var(--text)] truncate">
              {primaryLocation ? primaryLocation.label : 'Pilih lokasi manual'}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing || isOffline}
            aria-label="Segarkan data bahaya terbaru"
            className="min-h-[48px] px-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] inline-flex items-center gap-2 text-sm font-semibold text-[var(--text)] hover:border-[var(--brand)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>

          <Link
            href="/pengaturan"
            aria-label="Buka Pengaturan"
            className="md:hidden min-h-[48px] min-w-[48px] rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--text)] hover:border-[var(--brand)]"
          >
            <Settings className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* Responsive Website Grid: ActionCard Left (7 cols), Hazards & Readiness Right (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {actionCard ? (
            <ActionCard card={actionCard} isOffline={isOffline} />
          ) : (
            <div className="tb-card p-6 text-center space-y-3">
              <ShieldCheck className="h-10 w-10 text-[var(--brand)] mx-auto" />
              <h2 className="text-lg font-bold">Memuat status bahaya di sekitar Anda...</h2>
              <p className="text-sm text-[var(--text-muted)]">
                Pastikan backend API aktif atau gunakan data terakhir yang tersimpan di perangkat.
              </p>
            </div>
          )}

          {/* Quick Demo Simulation shortcut */}
          <div className="tb-card p-4 bg-[var(--surface-subtle)]/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FlaskConical className="h-5 w-5 text-[#DB2777] shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold text-[var(--text)]">Uji Mode Simulasi Demo</p>
                <p className="text-[var(--text-muted)]">
                  Simulasikan G. Semeru naik ke Siaga untuk melihat Kartu Aksi personal berubah.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickSim}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 whitespace-nowrap"
                style={{ backgroundColor: '#DB2777' }}
              >
                {simulating ? 'Memproses...' : 'Simulasi Semeru: Siaga'}
              </button>
              <Link
                href="/pengaturan#simulasi"
                className="min-h-[44px] px-3 rounded-xl text-xs font-bold border border-[var(--border)] bg-[var(--surface)] inline-flex items-center whitespace-nowrap"
              >
                Panel Demo
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Persiapan Anda */}
          <Link
            href="/rencana"
            className="tb-card p-4 flex items-center justify-between gap-3 hover:border-[var(--brand)] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-11 w-11 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm sm:text-base text-[var(--text)]">
                  Persiapan Anda: {checkedCount}/{checklistTotal} selesai
                </p>
                <div className="mt-1.5 h-2 w-44 sm:w-52 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((checkedCount / Math.max(1, checklistTotal)) * 100))}%`,
                      backgroundColor: 'var(--brand)',
                    }}
                  />
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[var(--text-muted)] shrink-0" />
          </Link>

          {/* Bahaya di sekitar Anda */}
          <section aria-labelledby="nearby-hazards-title" className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 id="nearby-hazards-title" className="text-base font-extrabold text-[var(--text)]">
                Bahaya di sekitar Anda
              </h3>
              <Link href="/peta" className="text-xs font-bold text-[var(--brand)] hover:underline">
                Lihat di peta ›
              </Link>
            </div>

            <div className="tb-card overflow-hidden">
              {volcanoes.slice(0, 4).map((volcano) => (
                <VolcanoHazardRow key={volcano.slug} volcano={volcano} />
              ))}
              {earthquakes.slice(0, 2).map((quake) => (
                <EarthquakeHazardRow key={quake.id} quake={quake} />
              ))}
              {volcanoes.length === 0 && earthquakes.length === 0 && (
                <div className="p-5 text-sm text-[var(--text-muted)] text-center">
                  Belum ada data bahaya tersimpan. Segarkan saat terhubung internet.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
