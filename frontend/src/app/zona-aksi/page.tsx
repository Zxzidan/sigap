'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FlaskConical,
  LocateFixed,
  MapPin,
  Megaphone,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ActionCard } from '@/components/ActionCard';
import { LocationAwarenessPanel } from '@/components/LocationAwarenessPanel';
import { ShareModal } from '@/components/ShareModal';
import { formatWibTime, PRESET_LOCATIONS } from '@/lib/geo';
import { fetchCommunityBrief } from '@/lib/api';

export default function ZonaAksiPage() {
  const {
    ready,
    profile,
    primaryLocation,
    volcanoes,
    evacuationPoints,
    actionCard,
    locationAwareness,
    isLoadingPublicApi,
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

  const [simulating, setSimulating] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareText, setShareText] = useState('');
  const [loadingBrief, setLoadingBrief] = useState(false);

  if (!ready) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
        <div className="h-64 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 h-96 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="xl:col-span-5 h-96 rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
      </div>
    );
  }

  const nearestVolcano = volcanoes[0];
  const nearestShelters = evacuationPoints.slice(0, 6);
  const activePresetId =
    PRESET_LOCATIONS.find((p) => p.id === primaryLocation?.id)?.id ?? 'custom';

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
          body: 'Gunakan pemilih wilayah manual di kanan atas halaman.',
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

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
      {/* Location & Sync Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Analisis poligon KRB &amp; panduan tindakan keluarga · Sinkronisasi{' '}
          <span className="tabular-nums font-medium text-[var(--text)]">
            {formatWibTime(locationAwareness?.fetched_at || lastUpdatedAt)}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <MapPin className="h-4 w-4 text-[var(--brand)] absolute left-3 pointer-events-none" />
            <select
              aria-label="Pilih lokasi pantauan aktif"
              value={activePresetId}
              onChange={(e) => handleLocationSwitch(e.target.value)}
              className="h-10 pl-9 pr-8 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-medium text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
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
            className="h-10 px-3.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text)] hover:border-[var(--brand)] transition-colors"
          >
            <LocateFixed className="h-4 w-4 text-[var(--brand)]" />
            <span>{locatingGps ? 'Mencari...' : 'GPS'}</span>
          </button>

          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing || isOffline}
            className="h-10 px-4 rounded-[12px] bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* 4-Domain Geohazard Location Awareness */}
      <LocationAwarenessPanel
        data={locationAwareness}
        loading={isLoadingPublicApi}
        locationLabel={primaryLocation?.label}
      />

      {/* Action Card + Household Profile + Simulation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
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

        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Household Profile Adjuster */}
          <section className="tb-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-[12px] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--text-heading)]">
                    Profil Rumah Tangga
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Menyesuaikan Kartu Aksi &amp; checklist Tas Siaga.
                  </p>
                </div>
              </div>
              <Link
                href="/pengaturan"
                className="text-xs font-semibold text-[var(--brand)] hover:underline shrink-0"
              >
                Lengkap ›
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { key: 'members' as const, label: 'Anggota', min: 1 },
                  { key: 'elderly' as const, label: 'Lansia', min: 0 },
                  { key: 'children' as const, label: 'Anak', min: 0 },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="p-3 rounded-[14px] bg-[var(--surface-subtle)] border border-[var(--border)] flex flex-col items-center gap-2"
                >
                  <span className="text-xs font-medium text-[var(--text-muted)]">{item.label}</span>
                  <div className="flex items-center gap-2">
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
                      className="h-7 w-7 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center font-bold text-sm tabular-nums">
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
                      className="h-7 w-7 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-xs">
              <span className="text-[var(--text-muted)] font-medium">Kendaraan:</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Tanpa' },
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
                    className={`h-8 px-3 rounded-[10px] text-xs font-semibold border transition-colors ${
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

          {/* Simulation & Community Broadcast */}
          <section className="tb-card p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[12px] bg-[#FFE2E5] dark:bg-rose-950/50 text-[#FA5A7D] flex items-center justify-center shrink-0">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <h2 className="text-[16px] font-semibold text-[var(--text-heading)]">
                    Simulasi &amp; Siaran Warga
                  </h2>
                </div>
                {isSimulationActive && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FFE2E5] text-[#C62828] whitespace-nowrap">
                    Simulasi Aktif
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Uji eskalasi status Gunung Semeru atau buat ringkasan situasi untuk grup WhatsApp RT/RW.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleQuickSim(3)}
                  disabled={simulating || isOffline}
                  className="h-10 px-2 rounded-[10px] text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: '#EF6C00' }}
                >
                  Semeru: Siaga
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSim(4)}
                  disabled={simulating || isOffline}
                  className="h-10 px-2 rounded-[10px] text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: '#C62828' }}
                >
                  Semeru: AWAS
                </button>
                <button
                  type="button"
                  onClick={() => exitSimulation()}
                  disabled={simulating || isOffline}
                  className="h-10 px-2 rounded-[10px] text-xs font-semibold border border-[var(--border)] bg-[var(--surface-subtle)] inline-flex items-center justify-center gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCommunityBrief}
                disabled={loadingBrief}
                className="w-full h-11 px-4 rounded-[12px] text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: '#1E8E3E' }}
              >
                <Megaphone className="h-4 w-4" />
                <span>
                  {loadingBrief
                    ? 'Menyiapkan ringkasan...'
                    : 'Buat Laporan Situasi WhatsApp RT/RW'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Posko Evakuasi Terdekat */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--text-heading)]">
              Posko Evakuasi Terdekat ({evacuationPoints.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Titik pengungsian BPBD dengan kapasitas &amp; rute langsung
            </p>
          </div>
          <Link
            href="/peta"
            className="text-xs font-semibold text-[var(--brand)] hover:underline whitespace-nowrap"
          >
            Lihat di Peta ›
          </Link>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {nearestShelters.map((shelter) => (
            <div
              key={shelter.id}
              className="p-4 rounded-[16px] border border-[var(--border)] bg-[var(--bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p className="font-semibold text-sm text-[var(--text)] leading-snug">
                  {shelter.name}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {shelter.address}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Kapasitas {shelter.capacity} orang
                  {shelter.contact_phone ? ` · Telp ${shelter.contact_phone}` : ''}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.lat},${shelter.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 self-start sm:self-center h-9 px-3 rounded-[10px] bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums"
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

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Mode Komunitas · Ringkasan Situasi Grup Warga"
        text={shareText}
      />
    </div>
  );
}
