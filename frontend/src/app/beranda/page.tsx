'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Activity,
  ArrowUpRight,
  ClipboardCheck,
  FlaskConical,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Megaphone,
  Minus,
  Mountain,
  Navigation,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ActionCard } from '@/components/ActionCard';
import { StatusBadge } from '@/components/StatusBadge';
import { ShareModal } from '@/components/ShareModal';
import { db } from '@/lib/db';
import { buildChecklistForHousehold } from '@/lib/checklist';
import { formatRelativeMinutes, formatWibTime, PRESET_LOCATIONS } from '@/lib/geo';
import { fetchCommunityBrief } from '@/lib/api';
import type { EvacuationPoint } from '@/lib/types';

const MiniMapView = dynamic(
  () => import('@/components/MapView').then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-muted)]">
        Memuat peta pantauan...
      </div>
    ),
  }
);

export default function BerandaDashboardPage() {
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
    lastUpdatedAt,
    isSimulationActive,
    isRefreshing,
    updateProfile,
    refreshData,
    triggerSimulation,
    exitSimulation,
    showToast,
  } = useApp();

  const [checkedCount, setCheckedCount] = useState(0);
  const [simulating, setSimulating] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState<EvacuationPoint | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareText, setShareText] = useState('');
  const [loadingBrief, setLoadingBrief] = useState(false);

  const checklistTotal = buildChecklistForHousehold(profile.household).length;
  const readinessPct = Math.min(100, Math.round((checkedCount / Math.max(1, checklistTotal)) * 100));

  useEffect(() => {
    db.checklist.toArray().then((rows) => {
      setCheckedCount(rows.filter((r) => r.checked).length);
    });
  }, [profile.household]);

  if (!ready) {
    return (
      <div className="px-6 sm:px-8 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
          <div className="xl:col-span-7 h-[460px] rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="xl:col-span-5 h-[460px] rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
      </div>
    );
  }

  const nearestVolcano = volcanoes[0];
  const latestQuake = earthquakes[0];
  const nearestShelters = evacuationPoints.slice(0, 4);

  const elevatedCount = volcanoes.filter((v) => v.level >= 2).length;

  const handleLocationSwitch = async (presetId: string) => {
    const chosen = PRESET_LOCATIONS.find((p) => p.id === presetId);
    if (!chosen) return;
    await updateProfile((prev) => {
      const others = prev.locations
        .filter((l) => l.id !== chosen.id)
        .map((l) => ({ ...l, isPrimary: false }));
      return {
        ...prev,
        onboarded: true,
        locations: [{ ...chosen, isPrimary: true }, ...others],
      };
    });
    showToast({ title: `Lokasi pantauan diubah ke ${chosen.label}`, tone: 'success' });
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast({ title: 'Browser tidak mendukung GPS', tone: 'warning' });
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocatingGps(false);
        const gpsLoc = {
          id: 'gps-current',
          label: `Lokasi GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isPrimary: true,
        };
        await updateProfile((prev) => ({
          ...prev,
          onboarded: true,
          locations: [
            gpsLoc,
            ...prev.locations
              .filter((l) => l.id !== 'gps-current')
              .map((l) => ({ ...l, isPrimary: false })),
          ],
        }));
        showToast({ title: 'Lokasi GPS berhasil diperbarui', tone: 'success' });
      },
      () => {
        setLocatingGps(false);
        showToast({
          title: 'Izin GPS ditolak',
          body: 'Gunakan pemilih wilayah manual di kanan atas dashboard.',
          tone: 'warning',
        });
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const handleQuickSim = async (level: 2 | 3 | 4) => {
    setSimulating(true);
    try {
      await triggerSimulation('semeru', level);
    } finally {
      setSimulating(false);
    }
  };

  const handleCommunityBrief = async () => {
    setLoadingBrief(true);
    const slug = nearestVolcano?.slug || 'semeru';
    try {
      const res = await fetchCommunityBrief(slug);
      setShareText(res.data.whatsapp_text);
      setShareOpen(true);
    } catch {
      setShareText(
        [
          `RINGKASAN SITUASI WARGA: ${nearestVolcano?.name || 'Gunung Semeru'}`,
          `Status: ${nearestVolcano?.level_roman || 'Level II'} (${nearestVolcano?.level_label || 'Waspada'})`,
          '1. Jauhi radius bahaya PVMBG dan sempadan sungai berhulu puncak.',
          '2. Siapkan tas siaga keluarga (obat lansia, masker, dokumen, air 3 hari).',
          '3. Ikuti arahan resmi BPBD setempat.',
        ].join('\n')
      );
      setShareOpen(true);
    } finally {
      setLoadingBrief(false);
    }
  };

  const activePresetId =
    PRESET_LOCATIONS.find((p) => p.id === primaryLocation?.id)?.id ?? 'custom';

  return (
    <div className="px-6 sm:px-8 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-8">
      {/* DASHBOARD HEADER & QUICK LOCATION SWITCHER */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-2 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {user ? `Selamat datang, ${user.name}` : 'Dashboard Kesiapsiagaan'}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Data resmi MAGMA Indonesia PVMBG · Diperbarui pukul {formatWibTime(lastUpdatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex items-center">
            <MapPin className="h-4 w-4 text-[var(--brand)] absolute left-3.5 pointer-events-none" />
            <select
              aria-label="Pilih lokasi pantauan aktif"
              value={activePresetId}
              onChange={(e) => handleLocationSwitch(e.target.value)}
              className="h-11 pl-10 pr-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-bold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            >
              {activePresetId === 'custom' && primaryLocation && (
                <option value="custom">{primaryLocation.label}</option>
              )}
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={locatingGps}
            className="h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-2 text-sm font-bold text-[var(--text)] hover:border-[var(--brand)] transition-colors"
          >
            <LocateFixed className="h-4 w-4 text-[var(--brand)]" />
            <span>{locatingGps ? 'Mencari...' : 'GPS'}</span>
          </button>

          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing || isOffline}
            className="h-11 px-4 rounded-xl bg-[var(--brand)] text-white inline-flex items-center gap-2 text-sm font-bold disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </header>

      {/* ROW 1: 4 SPACIOUS SUMMARY KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* KPI 1: Status Area Anda */}
        <div className="tb-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Status Area Anda
            </span>
            {actionCard && (
              <StatusBadge level={actionCard.level} label={actionCard.level_label} size="sm" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xl font-extrabold text-[var(--text)] truncate">
              {nearestVolcano ? nearestVolcano.name : 'Memuat data...'}
            </p>
            <p className="text-sm text-[var(--text-muted)]">
              {nearestVolcano?.distance_km !== undefined
                ? `${nearestVolcano.distance_km} km dari lokasi Anda`
                : 'Menghitung jarak lokasi...'}
            </p>
          </div>
          <p
            className={`text-xs font-bold pt-3 border-t border-[var(--border)] ${
              actionCard?.in_danger_zone ? 'text-rose-700' : 'text-[var(--brand)]'
            }`}
          >
            {actionCard?.in_danger_zone
              ? `Di dalam radius bahaya (${nearestVolcano?.danger_radius_km ?? '-'} km)`
              : `Di luar zona bahaya ${nearestVolcano?.danger_radius_km ?? '-'} km saat ini`}
          </p>
        </div>

        {/* KPI 2: Gunung Api Dipantau */}
        <div className="tb-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Gunung Api Aktif
            </span>
            <div className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
              <Mountain className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-extrabold text-[var(--text)]">{volcanoes.length}</p>
            <p className="text-sm text-[var(--text-muted)]">Gunung api nasional dipantau</p>
          </div>
          <p className="text-xs font-bold text-[var(--text-muted)] pt-3 border-t border-[var(--border)]">
            <strong className="text-[var(--text)]">{elevatedCount} gunung</strong> berstatus Waspada
            hingga Awas
          </p>
        </div>

        {/* KPI 3: Gempa Terkini */}
        <Link
          href={latestQuake ? `/gempa/${latestQuake.id}` : '/peta'}
          className="tb-card p-6 flex flex-col justify-between gap-4 hover:border-[var(--brand)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Gempa Terkini
            </span>
            <div className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2.5">
              <p className="text-3xl font-extrabold text-[var(--text)]">
                {latestQuake ? `M${latestQuake.magnitude.toFixed(1)}` : '-'}
              </p>
              {latestQuake && (
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {formatRelativeMinutes(latestQuake.time)}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--text-muted)] truncate">
              {latestQuake ? latestQuake.region : 'Belum ada data gempa terbaru'}
            </p>
          </div>
          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--brand)]">
              {latestQuake?.tsunami_potential ? 'Potensi Tsunami' : 'Tidak berpotensi tsunami'}
            </span>
            <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
        </Link>

        {/* KPI 4: Kesiapan Tas Siaga */}
        <Link
          href="/rencana"
          className="tb-card p-6 flex flex-col justify-between gap-4 hover:border-[var(--brand)] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Kesiapan Tas Siaga
            </span>
            <div className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-3xl font-extrabold text-[var(--text)]">{readinessPct}%</p>
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                {checkedCount} / {checklistTotal} item
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${readinessPct}%`, backgroundColor: 'var(--brand)' }}
              />
            </div>
          </div>
          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Tersimpan offline di perangkat</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </div>
        </Link>
      </div>

      {/* ROW 2: COMMAND SPLIT — ACTION CARD (7 COLS) + INTERACTIVE LIVE MAP (5 COLS) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          {actionCard ? (
            <ActionCard card={actionCard} isOffline={isOffline} />
          ) : (
            <div className="tb-card p-8 flex-1 flex flex-col items-center justify-center text-center space-y-3">
              <ShieldCheck className="h-11 w-11 text-[var(--brand)]" />
              <h2 className="text-lg font-bold">Menyiapkan Kartu Aksi Personal...</h2>
              <p className="text-sm text-[var(--text-muted)]">
                Menghitung jarak lokasi dan rekomendasi PVMBG untuk keluarga Anda.
              </p>
            </div>
          )}
        </div>

        {/* Live Interactive Geohazard Mini-Map Widget */}
        <section className="xl:col-span-5 tb-card overflow-hidden flex flex-col min-h-[460px]">
          <div className="px-6 py-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MapIcon className="h-5 w-5 text-[var(--brand)]" />
              <div>
                <h2 className="text-base font-extrabold text-[var(--text)]">
                  Peta Zona Bahaya & Shelter
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Radius bahaya PVMBG & posko evakuasi BPBD
                </p>
              </div>
            </div>
            <Link
              href="/peta"
              className="h-9 px-3.5 rounded-xl bg-[var(--surface-subtle)] text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)] inline-flex items-center gap-1 transition-colors shrink-0"
            >
              <span>Peta Penuh</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="relative flex-1 min-h-[340px]">
            <MiniMapView
              volcanoes={volcanoes}
              earthquakes={earthquakes}
              evacuationPoints={evacuationPoints}
              userLocation={primaryLocation}
              filter="all"
              focusSlug={nearestVolcano?.slug ?? null}
              onSelectEvacPoint={(p) => setSelectedShelter(p)}
            />
          </div>

          <div className="px-6 py-4 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 text-xs sm:text-sm">
            {selectedShelter ? (
              <>
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-[var(--text)] truncate">{selectedShelter.name}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    Kapasitas {selectedShelter.capacity} orang · {selectedShelter.distance_km ?? '-'} km
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedShelter.lat},${selectedShelter.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 h-9 px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-bold inline-flex items-center"
                >
                  Buka Rute
                </a>
              </>
            ) : (
              <>
                <span className="text-xs text-[var(--text-muted)]">
                  Klik marker segitiga gunung atau pin &quot;H&quot; untuk melihat detail shelter.
                </span>
                <span className="text-xs font-bold text-[var(--brand)] shrink-0">
                  {evacuationPoints.length} Posko Aktif
                </span>
              </>
            )}
          </div>
        </section>
      </div>

      {/* ROW 3: FULL-WIDTH VOLCANO STATUS TABLE (ZERO WRAPPING, ZERO TRUNCATION) */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Status Gunung Api Nasional
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Diurutkan dari jarak terdekat ke lokasi pantauan Anda.
            </p>
          </div>
          <Link
            href="/peta"
            className="text-xs sm:text-sm font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
          >
            Lihat di Peta ›
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] bg-[var(--surface-subtle)]/60">
                <th className="py-3.5 px-6 whitespace-nowrap">Gunung Api</th>
                <th className="py-3.5 px-5 whitespace-nowrap">Provinsi</th>
                <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-5 whitespace-nowrap">VONA</th>
                <th className="py-3.5 px-5 whitespace-nowrap text-right">Radius</th>
                <th className="py-3.5 px-5 whitespace-nowrap text-right">Jarak</th>
                <th className="py-3.5 px-6 whitespace-nowrap text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {volcanoes.map((v) => (
                <tr key={v.slug} className="hover:bg-[var(--surface-subtle)]/40 transition-colors">
                  <td className="py-4 px-6 font-bold text-[var(--text)] whitespace-nowrap">
                    {v.name}
                  </td>
                  <td className="py-4 px-5 text-xs sm:text-sm text-[var(--text-muted)] whitespace-nowrap">
                    {v.province}
                  </td>
                  <td className="py-4 px-5 whitespace-nowrap">
                    <StatusBadge level={v.level} label={v.level_label} size="sm" />
                  </td>
                  <td className="py-4 px-5 whitespace-nowrap">
                    <span className="inline-block text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] whitespace-nowrap">
                      {v.vona_code ?? '-'}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap text-right">
                    {v.danger_radius_km} km
                  </td>
                  <td className="py-4 px-5 text-xs sm:text-sm font-bold text-[var(--text)] tabular-nums whitespace-nowrap text-right">
                    {v.distance_km !== undefined ? `${v.distance_km} km` : '-'}
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap text-right">
                    <Link
                      href={`/gunung/${v.slug}`}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
                    >
                      <span>Detail</span>
                      <span aria-hidden="true">›</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ROW 4: POSKO EVAKUASI BPBD & GEMPA BUMI TERKINI SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">
        {/* Posko Evakuasi Terdekat */}
        <section className="tb-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Posko Evakuasi Terdekat ({evacuationPoints.length})
            </h2>
            <Link
              href="/peta"
              className="text-xs font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
            >
              Semua Posko ›
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {nearestShelters.map((shelter) => (
              <div key={shelter.id} className="px-6 py-5 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <p className="font-bold text-sm sm:text-base text-[var(--text)]">
                    {shelter.name}
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    {shelter.address}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[var(--text-muted)]">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] whitespace-nowrap">
                      Kapasitas {shelter.capacity} orang
                    </span>
                    {shelter.contact_phone && (
                      <span className="px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] whitespace-nowrap">
                        Telp {shelter.contact_phone}
                      </span>
                    )}
                  </div>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.lat},${shelter.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 h-10 px-3.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Navigation className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {shelter.distance_km !== undefined ? `${shelter.distance_km} km` : 'Rute'}
                  </span>
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Gempa Bumi Terkini */}
        <section className="tb-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Gempa Bumi Terkini ({earthquakes.length})
            </h2>
            <Link
              href="/peta"
              className="text-xs font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
            >
              Lihat di Peta ›
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {earthquakes.map((q) => (
              <Link
                key={q.id}
                href={`/gempa/${q.id}`}
                className="px-6 py-5 flex items-center justify-between gap-4 hover:bg-[var(--surface-subtle)]/50 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className="h-12 w-12 rounded-xl flex items-center justify-center font-extrabold text-sm text-white shrink-0 tabular-nums"
                    style={{
                      backgroundColor:
                        q.magnitude >= 5.0 || q.tsunami_potential ? '#C62828' : '#EF6C00',
                    }}
                  >
                    {q.magnitude.toFixed(1)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-sm sm:text-base text-[var(--text)] truncate">
                      {q.region}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                      Kedalaman {q.depth_km} km · {formatRelativeMinutes(q.time)}
                    </p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-bold text-[var(--text-muted)] whitespace-nowrap tabular-nums shrink-0">
                  {q.distance_km !== undefined ? `${q.distance_km} km` : 'Detail ›'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* ROW 4: INLINE HOUSEHOLD PROFILE TUNER + DEMO SIMULATION & COMMUNITY WA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        {/* Inline Household Profile Adjuster */}
        <section className="tb-card p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-[var(--text)]">
                  Profil Siaga Rumah Tangga
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  Sesuaikan komposisi keluarga agar rekomendasi Kartu Aksi & Tas Siaga akurat.
                </p>
              </div>
            </div>
            <Link
              href="/pengaturan"
              className="text-xs font-bold text-[var(--brand)] hover:underline shrink-0"
            >
              Lengkap ›
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3.5">
            {(
              [
                { key: 'members' as const, label: 'Anggota', min: 1 },
                { key: 'elderly' as const, label: 'Lansia', min: 0 },
                { key: 'children' as const, label: 'Anak', min: 0 },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex flex-col items-center gap-2"
              >
                <span className="text-xs font-bold text-[var(--text-muted)]">{item.label}</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={`Kurangi ${item.label}`}
                    onClick={() =>
                      updateProfile((prev) => ({
                        ...prev,
                        household: {
                          ...prev.household,
                          [item.key]: Math.max(item.min, prev.household[item.key] - 1),
                        },
                      }))
                    }
                    className="h-8 w-8 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-extrabold text-base">
                    {profile.household[item.key]}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tambah ${item.label}`}
                    onClick={() =>
                      updateProfile((prev) => ({
                        ...prev,
                        household: {
                          ...prev.household,
                          [item.key]: Math.min(20, prev.household[item.key] + 1),
                        },
                      }))
                    }
                    className="h-8 w-8 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)] text-xs sm:text-sm">
            <span className="text-[var(--text-muted)] font-semibold">Kendaraan evakuasi:</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'none', label: 'Tanpa Kendaraan' },
                  { id: 'motor', label: 'Motor' },
                  { id: 'car', label: 'Mobil' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    updateProfile((prev) => ({
                      ...prev,
                      household: { ...prev.household, vehicle: v.id },
                    }))
                  }
                  className={`h-9 px-3.5 rounded-xl text-xs font-bold border transition-colors ${
                    profile.household.vehicle === v.id
                      ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                      : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Simulation & Community Broadcast Controls */}
        <section className="tb-card p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-pink-50 text-[#DB2777] flex items-center justify-center shrink-0">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <h2 className="text-base font-extrabold text-[var(--text)]">
                  Simulasi Kenaikan Level & Siaran Warga
                </h2>
              </div>
              {isSimulationActive && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-pink-100 text-pink-800">
                  Simulasi Aktif
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Uji skenario perubahan status Gunung Semeru untuk melihat reaksi dashboard secara
              real-time, atau buat laporan situasi resmi untuk dibagikan ke grup WhatsApp RT/RW.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleQuickSim(3)}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50"
                style={{ backgroundColor: '#EF6C00' }}
              >
                Semeru: Siaga
              </button>
              <button
                type="button"
                onClick={() => handleQuickSim(4)}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50"
                style={{ backgroundColor: '#C62828' }}
              >
                Semeru: AWAS
              </button>
              <button
                type="button"
                onClick={() => exitSimulation()}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold border border-[var(--border)] bg-[var(--surface-subtle)] inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCommunityBrief}
              disabled={loadingBrief}
              className="w-full min-h-[46px] px-4 rounded-xl text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: '#1E8E3E' }}
            >
              <Megaphone className="h-4 w-4" />
              <span>
                {loadingBrief
                  ? 'Menyiapkan ringkasan...'
                  : 'Buat Laporan Situasi Grup WhatsApp RT/RW'}
              </span>
            </button>
          </div>
        </section>
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Mode Komunitas · Ringkasan Situasi Grup Warga"
        text={shareText}
      />
    </div>
  );
}
