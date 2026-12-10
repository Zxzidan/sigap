'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowUpRight,
  ClipboardCheck,
  CloudFog,
  Compass,
  Layers,
  LocateFixed,
  MapPin,
  Radio,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ShareModal } from '@/components/ShareModal';
import {
  EruptionTelemetryLineCard,
  LocationRiskAreaCard,
  RadiusVsDistanceCard,
  VenVonaBarChartCard,
  VolcanoStatusTableCard,
  VonaAshStackedCard,
} from '@/components/FigmaDashboardCharts';
import { db } from '@/lib/db';
import { buildChecklistForHousehold } from '@/lib/checklist';
import { formatWibTime, PRESET_LOCATIONS } from '@/lib/geo';
import { fetchCommunityBrief } from '@/lib/api';
import type { AviationColorCode, EvacuationPoint } from '@/lib/types';

const MiniMapView = dynamic(
  () => import('@/components/MapView').then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text-muted)]">
        Memuat peta pantauan...
      </div>
    ),
  }
);

const AVIATION_RANK: AviationColorCode[] = ['RED', 'ORANGE', 'YELLOW', 'GREEN'];

export default function BerandaDashboardPage() {
  const {
    ready,
    profile,
    primaryLocation,
    volcanoes,
    earthquakes,
    evacuationPoints,
    locationAwareness,
    capFeed,
    mapLayers,
    magmaV2Dashboard,
    isLoadingPublicApi,
    isOffline,
    lastUpdatedAt,
    isRefreshing,
    updateProfile,
    refreshData,
    showToast,
  } = useApp();

  const [checkedCount, setCheckedCount] = useState(0);
  const [locatingGps, setLocatingGps] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState<EvacuationPoint | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareText, setShareText] = useState('');
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [wmsEnabled, setWmsEnabled] = useState(false);
  const [mapFocusCoords, setMapFocusCoords] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);

  const checklistTotal = buildChecklistForHousehold(profile.household).length;
  const readinessPct = Math.min(100, Math.round((checkedCount / Math.max(1, checklistTotal)) * 100));

  useEffect(() => {
    db.checklist.toArray().then((rows) => {
      setCheckedCount(rows.filter((r) => r.checked).length);
    });
  }, [profile.household]);

  const peakAshSummary = useMemo(() => {
    const telemetry = capFeed?.analytics?.eruption_telemetry ?? [];
    let maxHeight = 0;
    for (const item of telemetry) {
      if ((item.ash_height_m ?? 0) > maxHeight) {
        maxHeight = item.ash_height_m ?? 0;
      }
    }

    const byAlert = capFeed?.analytics?.aviation_by_alert;
    let highestCode: AviationColorCode | null = null;
    if (byAlert) {
      for (const code of AVIATION_RANK) {
        if ((byAlert[code] ?? 0) > 0) {
          highestCode = code;
          break;
        }
      }
    }

    return { maxHeight, highestCode };
  }, [capFeed]);

  if (!ready) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 h-[320px] rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="xl:col-span-5 h-[320px] rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 h-[340px] rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="xl:col-span-4 h-[340px] rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="xl:col-span-3 h-[340px] rounded-[20px] bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
      </div>
    );
  }

  const nearestVolcano = volcanoes[0];
  const featuredWmsLayer = mapLayers?.featured_layers?.[0] ?? {
    id: 'stakeholder_pvmbg:Jabar_Zonasi',
    label: 'Zonasi Bahaya Geologi Jawa Barat',
    workspace: 'stakeholder_pvmbg',
    center: { lat: -6.9175, lng: 107.6191, zoom: 9 },
  };
  const capPolygons = capFeed?.analytics?.map_polygons ?? [];

  const handleLocationSwitch = async (presetId: string) => {
    const chosen = PRESET_LOCATIONS.find((p) => p.id === presetId);
    if (!chosen) return;
    setMapFocusCoords(null);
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
        setMapFocusCoords(null);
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

  const handleToggleWms = () => {
    const next = !wmsEnabled;
    setWmsEnabled(next);
    if (next) {
      setMapFocusCoords(featuredWmsLayer.center);
      showToast({
        title: 'Layer WMS PVMBG diaktifkan',
        body: `Menampilkan tile publik ${featuredWmsLayer.id} (Jawa Barat).`,
        tone: 'info',
      });
    } else {
      setMapFocusCoords(null);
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

  const resolvedRegionLabel =
    locationAwareness?.region?.kab_kota && locationAwareness?.region?.provinsi
      ? `${locationAwareness.region.kab_kota}, ${locationAwareness.region.provinsi}`
      : primaryLocation?.label || 'Indonesia';

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1480px] mx-auto space-y-6">
      {/* COMPACT LOCATION & SYNC UTILITY STRIP */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Data live{' '}
          <strong className="text-[var(--text)] font-semibold">
            {magmaV2Dashboard?.available ? 'MAGMA API v2 · PVMBG' : 'MAGMA Public API · PVMBG'}
          </strong>{' '}
          · Sinkronisasi{' '}
          <span className="tabular-nums font-medium text-[var(--text)]">
            {formatWibTime(magmaV2Dashboard?.fetched_at || capFeed?.fetched_at || lastUpdatedAt)}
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

      {/* ROW 1 (7 + 5): Ringkasan Geohazard + Telemetri Erupsi */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 tb-card p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold text-[var(--text-heading)] leading-tight">
                Ringkasan Geohazard
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
                {resolvedRegionLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCommunityBrief}
              disabled={loadingBrief}
              className="h-10 px-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--brand)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="h-4 w-4" />
              <span>{loadingBrief ? 'Menyiapkan...' : 'Siaran WA'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* Tile 1: Zona KRB (PVMBG Crimson Soft) -> /zona-aksi */}
            <Link
              href="/zona-aksi"
              className="rounded-[16px] bg-[#FDF2F2] dark:bg-rose-950/45 border border-[#F5D0D0] dark:border-rose-900/60 p-4 flex flex-col justify-between gap-3 min-h-[164px] hover:border-[#C62828]/50 transition-all"
            >
              <span className="h-10 w-10 rounded-full bg-[#C62828] text-white flex items-center justify-center shrink-0">
                <Compass className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-[22px] font-semibold text-[#14202B] dark:text-white leading-tight tabular-nums">
                  {locationAwareness?.available
                    ? `${locationAwareness.risk_summary.active_zones_count}/4`
                    : '-'}
                </p>
                <p className="text-[13px] font-medium text-[#3B4D5E] dark:text-slate-200 leading-snug">
                  Zona KRB
                </p>
                <p className="text-[11px] font-semibold text-[#C62828] dark:text-rose-300 capitalize">
                  {locationAwareness?.available
                    ? `Risiko ${locationAwareness.risk_summary.highest_risk.replace('_', ' ')}`
                    : 'Geospatial API'}
                </p>
              </div>
            </Link>

            {/* Tile 2: Alert CAP (PVMBG Siaga Amber Soft) -> /peringatan */}
            <Link
              href="/peringatan"
              className="rounded-[16px] bg-[#FFF5EB] dark:bg-amber-950/45 border border-[#F7D9B9] dark:border-amber-900/60 p-4 flex flex-col justify-between gap-3 min-h-[164px] hover:border-[#EF6C00]/50 transition-all"
            >
              <span className="h-10 w-10 rounded-full bg-[#EF6C00] text-white flex items-center justify-center shrink-0">
                <Radio className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-[22px] font-semibold text-[#14202B] dark:text-white leading-tight tabular-nums">
                  {capFeed?.available ? capFeed.analytics.totals.total_entries : '-'}
                </p>
                <p className="text-[13px] font-medium text-[#3B4D5E] dark:text-slate-200 leading-snug">
                  Alert CAP
                </p>
                <p className="text-[11px] font-semibold text-[#C45500] dark:text-amber-300 tabular-nums">
                  {capFeed?.available
                    ? `${capFeed.analytics.totals.ven_count} VEN · ${capFeed.analytics.totals.vona_count} VONA`
                    : 'Feed CAP Live'}
                </p>
              </div>
            </Link>

            {/* Tile 3: Kolom Abu (SIGAP Brand Teal Soft) -> /peringatan */}
            <Link
              href="/peringatan"
              className="rounded-[16px] bg-[#E6F3F2] dark:bg-teal-950/45 border border-[#BFE0DD] dark:border-teal-900/60 p-4 flex flex-col justify-between gap-3 min-h-[164px] hover:border-[#1F5F5B]/50 transition-all"
            >
              <span className="h-10 w-10 rounded-full bg-[#1F5F5B] text-white flex items-center justify-center shrink-0">
                <CloudFog className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-[22px] font-semibold text-[#14202B] dark:text-white leading-tight tabular-nums">
                  {peakAshSummary.maxHeight > 0
                    ? `${peakAshSummary.maxHeight.toLocaleString('id-ID')} m`
                    : '-'}
                </p>
                <p className="text-[13px] font-medium text-[#3B4D5E] dark:text-slate-200 leading-snug">
                  Kolom Abu
                </p>
                <p className="text-[11px] font-semibold text-[#1F5F5B] dark:text-teal-300">
                  {peakAshSummary.highestCode
                    ? `VONA ${peakAshSummary.highestCode}`
                    : 'Observasi CAP'}
                </p>
              </div>
            </Link>

            {/* Tile 4: Tas Siaga (PVMBG Normal Forest Green Soft) -> /rencana */}
            <Link
              href="/rencana"
              className="rounded-[16px] bg-[#EDF7EE] dark:bg-emerald-950/45 border border-[#C6E4C9] dark:border-emerald-900/60 p-4 flex flex-col justify-between gap-3 min-h-[164px] hover:border-[#2E7D32]/50 transition-all"
            >
              <span className="h-10 w-10 rounded-full bg-[#2E7D32] text-white flex items-center justify-center shrink-0">
                <ClipboardCheck className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-[22px] font-semibold text-[#14202B] dark:text-white leading-tight tabular-nums">
                  {readinessPct}%
                </p>
                <p className="text-[13px] font-medium text-[#3B4D5E] dark:text-slate-200 leading-snug">
                  Tas Siaga
                </p>
                <p className="text-[11px] font-semibold text-[#2E7D32] dark:text-emerald-300 tabular-nums">
                  {checkedCount}/{checklistTotal} item siap
                </p>
              </div>
            </Link>
          </div>
        </section>

        <div className="xl:col-span-5">
          <EruptionTelemetryLineCard capFeed={capFeed} loading={isLoadingPublicApi} />
        </div>
      </div>

      {/* ROW 2 (5 + 4 + 3): VEN vs VONA + Profil 4 Zona KRB + Radius vs Jarak */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5">
          <VenVonaBarChartCard capFeed={capFeed} volcanoes={volcanoes} />
        </div>
        <div className="lg:col-span-4">
          <LocationRiskAreaCard
            locationAwareness={locationAwareness}
            loading={isLoadingPublicApi}
          />
        </div>
        <div className="lg:col-span-3">
          <RadiusVsDistanceCard volcanoes={volcanoes} />
        </div>
      </div>

      {/* ROW 3 (5 + 4 + 3): Status Gunung Api + Peta Geohazard + Kode VONA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5">
          <VolcanoStatusTableCard volcanoes={volcanoes} />
        </div>

        <section className="lg:col-span-4 tb-card overflow-hidden flex flex-col min-h-[360px]">
          <div className="px-5 pt-5 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[var(--text-heading)] leading-snug">
                Peta Geohazard
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                CAP PVMBG &amp; Posko BPBD
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleWms}
                aria-pressed={wmsEnabled}
                title="Toggle layer WMS Zonasi PVMBG"
                className={`h-8 px-2.5 rounded-[8px] text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors whitespace-nowrap ${
                  wmsEnabled
                    ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text)] border-[var(--border)] hover:border-[var(--brand)]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>WMS</span>
              </button>
              <Link
                href="/peta"
                className="h-8 px-2.5 rounded-[8px] bg-[var(--brand-soft)] text-[var(--brand)] text-[11px] font-semibold inline-flex items-center gap-1 hover:opacity-90 whitespace-nowrap"
              >
                <span>Penuh</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="relative flex-1 min-h-[240px] mx-4 mb-3 rounded-[14px] overflow-hidden border border-[var(--border)]">
            <MiniMapView
              volcanoes={volcanoes}
              earthquakes={earthquakes}
              evacuationPoints={evacuationPoints}
              userLocation={primaryLocation}
              filter="all"
              focusSlug={nearestVolcano?.slug ?? null}
              focusCoords={mapFocusCoords}
              capPolygons={capPolygons}
              wmsOverlay={
                mapLayers?.wms_url
                  ? {
                      enabled: wmsEnabled,
                      wmsUrl: mapLayers.wms_url,
                      layerName: featuredWmsLayer.id,
                    }
                  : null
              }
              onSelectEvacPoint={(p) => setSelectedShelter(p)}
            />
          </div>

          <div className="px-5 pb-4 flex items-center justify-between gap-2 text-xs">
            {selectedShelter ? (
              <>
                <span className="font-semibold text-[var(--text)]">
                  {selectedShelter.name} ({selectedShelter.distance_km ?? '-'} km)
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedShelter.lat},${selectedShelter.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--brand)] hover:underline shrink-0 whitespace-nowrap"
                >
                  Rute ›
                </a>
              </>
            ) : (
              <>
                <span className="text-[var(--text-muted)]">
                  {capPolygons.length} poligon CAP · {evacuationPoints.length} posko
                </span>
                <span className="font-semibold text-[var(--brand)] shrink-0 whitespace-nowrap">
                  {wmsEnabled ? 'WMS Aktif' : 'Leaflet Live'}
                </span>
              </>
            )}
          </div>
        </section>

        <div className="lg:col-span-3">
          <VonaAshStackedCard capFeed={capFeed} />
        </div>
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
