'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ClipboardCheck,
  FlaskConical,
  MapPin,
  Megaphone,
  Mountain,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { OnboardingFlow } from '@/components/OnboardingFlow';
import { ActionCard } from '@/components/ActionCard';
import { EarthquakeHazardRow, VolcanoHazardRow } from '@/components/HazardListItem';
import { StatusBadge } from '@/components/StatusBadge';
import { db } from '@/lib/db';
import { buildChecklistForHousehold } from '@/lib/checklist';

export default function BerandaAppPage() {
  const {
    ready,
    user,
    profile,
    primaryLocation,
    volcanoes,
    earthquakes,
    evacuationPoints,
    actionCard,
    isOffline,
    isRefreshing,
    refreshData,
    triggerSimulation,
  } = useApp();

  const [checkedCount, setCheckedCount] = useState(0);
  const [simulating, setSimulating] = useState(false);

  const checklistTotal = buildChecklistForHousehold(profile.household).length;
  const readinessPct = Math.min(100, Math.round((checkedCount / Math.max(1, checklistTotal)) * 100));

  useEffect(() => {
    db.checklist.toArray().then((rows) => {
      setCheckedCount(rows.filter((r) => r.checked).length);
    });
  }, [profile.household]);

  if (!ready) {
    return (
      <div className="p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-28 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-28 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-28 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
        <div className="h-64 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
      </div>
    );
  }

  if (!profile.onboarded) {
    return <OnboardingFlow />;
  }

  const nearestVolcano = volcanoes[0];
  const nearestShelters = evacuationPoints.slice(0, 3);

  const handleQuickSim = async (level: 3 | 4) => {
    setSimulating(true);
    try {
      await triggerSimulation('semeru', level);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Dashboard Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)]">
            {user ? `Halo, ${user.name}` : 'Dashboard Status Saya'}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Ringkasan bahaya geologi terkini dan panduan tindakan personal Anda.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/pengaturan#lokasi"
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text)] hover:border-[var(--brand)] max-w-[260px]"
          >
            <MapPin className="h-4 w-4 text-[var(--brand)] shrink-0" />
            <span className="truncate">
              {primaryLocation ? primaryLocation.label : 'Pilih lokasi'}
            </span>
          </Link>
          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing || isOffline}
            aria-label="Segarkan data bahaya terbaru"
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--text)] hover:border-[var(--brand)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
        </div>
      </div>

      {/* FLOWBITE GRID ROW 1: 3-Column KPI Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="tb-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Gunung Terdekat
            </span>
            <Mountain className="h-4 w-4 text-[var(--brand)]" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-lg font-extrabold text-[var(--text)] truncate">
              {nearestVolcano ? nearestVolcano.name : 'Memuat...'}
            </p>
            {nearestVolcano && (
              <StatusBadge level={nearestVolcano.level} label={nearestVolcano.level_label} size="sm" />
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {nearestVolcano?.distance_km !== undefined
              ? `${nearestVolcano.distance_km} km dari lokasi Anda · Radius ${nearestVolcano.danger_radius_km} km`
              : 'Sumber resmi MAGMA PVMBG'}
          </p>
        </div>

        <Link
          href="/rencana"
          className="tb-card p-4 flex flex-col justify-between gap-2 hover:border-[var(--brand)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Kesiapan Tas Siaga
            </span>
            <ClipboardCheck className="h-4 w-4 text-[var(--brand)]" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-lg font-extrabold text-[var(--text)]">
              {checkedCount} / {checklistTotal} item
            </p>
            <span className="text-xs font-bold text-[var(--brand)]">{readinessPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${readinessPct}%`, backgroundColor: 'var(--brand)' }}
            />
          </div>
        </Link>

        <Link
          href="/peta"
          className="tb-card p-4 flex flex-col justify-between gap-2 hover:border-[var(--brand)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Posko Evakuasi Terdekat
            </span>
            <Navigation className="h-4 w-4 text-[var(--brand)]" />
          </div>
          <p className="text-base font-extrabold text-[var(--text)] truncate">
            {nearestShelters[0]?.name ?? 'Buka Peta Shelter'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {nearestShelters[0]
              ? `${nearestShelters[0].distance_km ?? '-'} km · Kapasitas ${nearestShelters[0].capacity} orang`
              : 'Data titik evakuasi BPBD'}
          </p>
        </Link>
      </div>

      {/* FLOWBITE GRID ROW 2: Full-Width Featured ActionCard */}
      <div>
        {actionCard ? (
          <ActionCard card={actionCard} isOffline={isOffline} />
        ) : (
          <div className="tb-card p-6 text-center space-y-2">
            <ShieldCheck className="h-9 w-9 text-[var(--brand)] mx-auto" />
            <h2 className="text-lg font-bold">Memuat Kartu Aksi Personal...</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Pastikan backend API aktif atau gunakan data terakhir yang tersimpan offline.
            </p>
          </div>
        )}
      </div>

      {/* FLOWBITE GRID ROW 3: 2x2 Panel Grid (Volcanoes, Earthquakes, Shelters, Demo Simulation) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Panel 1: Gunung Api Terdekat */}
        <section className="tb-card overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[var(--text)] inline-flex items-center gap-2">
              <Mountain className="h-4 w-4 text-[var(--brand)]" />
              <span>Status Gunung Api Terdekat</span>
            </h2>
            <Link href="/peta" className="text-xs font-bold text-[var(--brand)] hover:underline">
              Peta ›
            </Link>
          </div>
          <div>
            {volcanoes.slice(0, 4).map((volcano) => (
              <VolcanoHazardRow key={volcano.slug} volcano={volcano} />
            ))}
          </div>
        </section>

        {/* Panel 2: Gempa Bumi Terkini */}
        <section className="tb-card overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[var(--text)] inline-flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--brand)]" />
              <span>Gempa Bumi Terkini</span>
            </h2>
            <Link href="/peta" className="text-xs font-bold text-[var(--brand)] hover:underline">
              Semua ›
            </Link>
          </div>
          <div>
            {earthquakes.slice(0, 4).map((quake) => (
              <EarthquakeHazardRow key={quake.id} quake={quake} />
            ))}
            {earthquakes.length === 0 && (
              <p className="p-4 text-sm text-[var(--text-muted)]">
                Belum ada gempa signifikan tercatat di sekitar lokasi Anda.
              </p>
            )}
          </div>
        </section>

        {/* Panel 3: Titik Evakuasi Terdekat */}
        <section className="tb-card overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[var(--text)] inline-flex items-center gap-2">
              <Navigation className="h-4 w-4 text-[var(--brand)]" />
              <span>Titik Evakuasi BPBD Terdekat</span>
            </h2>
            <Link href="/peta" className="text-xs font-bold text-[var(--brand)] hover:underline">
              Lihat Rute ›
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {nearestShelters.map((shelter) => (
              <div key={shelter.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[var(--text)] truncate">{shelter.name}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {shelter.district} · Kapasitas {shelter.capacity} orang
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.lat},${shelter.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 min-h-[38px] px-3 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-bold inline-flex items-center gap-1"
                >
                  <span>{shelter.distance_km !== undefined ? `${shelter.distance_km} km` : 'Rute'}</span>
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Panel 4: Mode Simulasi Demo */}
        <section className="tb-card p-5 flex flex-col justify-between gap-4 bg-[var(--surface-subtle)]/40">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-[#DB2777]" />
              <h2 className="text-sm font-extrabold text-[var(--text)]">
                Mode Simulasi Demo & Uji Notifikasi
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Uji perubahan status Gunung Semeru secara real-time untuk melihat Kartu Aksi Personal
              dan notifikasi `[SIMULASI]` beradaptasi otomatis.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleQuickSim(3)}
              disabled={simulating || isOffline}
              className="min-h-[42px] px-4 rounded-xl text-xs font-bold text-white disabled:opacity-50"
              style={{ backgroundColor: '#EF6C00' }}
            >
              {simulating ? 'Memproses...' : 'Simulasi Semeru: Siaga'}
            </button>
            <button
              type="button"
              onClick={() => handleQuickSim(4)}
              disabled={simulating || isOffline}
              className="min-h-[42px] px-4 rounded-xl text-xs font-bold text-white disabled:opacity-50"
              style={{ backgroundColor: '#C62828' }}
            >
              Simulasi Semeru: AWAS
            </button>
            <Link
              href="/pengaturan#simulasi"
              className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold border border-[var(--border)] bg-[var(--surface)] inline-flex items-center"
            >
              Panel Lengkap & Bot
            </Link>
          </div>
        </section>
      </div>

      {/* FLOWBITE GRID ROW 4: Full-Width Family Profile & Community Banner */}
      <section className="tb-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Profil Siaga Keluarga & Mode Komunitas Relawan
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              Aktif: {profile.household.members} anggota · {profile.household.elderly} lansia ·{' '}
              {profile.household.children} anak · Kendaraan:{' '}
              {profile.household.vehicle === 'car'
                ? 'Mobil'
                : profile.household.vehicle === 'motor'
                ? 'Sepeda Motor'
                : 'Koordinasi jemputan'}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/rencana"
            className="min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5"
            style={{ backgroundColor: '#1E8E3E' }}
          >
            <Megaphone className="h-4 w-4" />
            <span>Buat Laporan WA RT/RW</span>
          </Link>
          <Link
            href="/pengaturan"
            className="min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold border border-[var(--border)] bg-[var(--surface-subtle)] inline-flex items-center"
          >
            Ubah Profil
          </Link>
        </div>
      </section>
    </div>
  );
}
