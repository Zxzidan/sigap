'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowUpRight,
  ClipboardCheck,
  CloudFog,
  Compass,
  FlaskConical,
  Layers,
  LocateFixed,
  Lock,
  Map as MapIcon,
  MapPin,
  Megaphone,
  Minus,
  Navigation,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ActionCard } from '@/components/ActionCard';
import { StatusBadge } from '@/components/StatusBadge';
import { ShareModal } from '@/components/ShareModal';
import { LocationAwarenessPanel } from '@/components/LocationAwarenessPanel';
import { CapTelemetryPanel } from '@/components/CapTelemetryPanel';
import { db } from '@/lib/db';
import { buildChecklistForHousehold } from '@/lib/checklist';
import { formatRelativeMinutes, formatWibTime, PRESET_LOCATIONS } from '@/lib/geo';
import { fetchCommunityBrief } from '@/lib/api';
import type { AviationColorCode, EvacuationPoint } from '@/lib/types';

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

const AVIATION_RANK: AviationColorCode[] = ['RED', 'ORANGE', 'YELLOW', 'GREEN'];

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
    locationAwareness,
    capFeed,
    mapLayers,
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

  const [checkedCount, setCheckedCount] = useState(0);
  const [simulating, setSimulating] = useState(false);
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
    let maxVolcano: string | null = null;
    for (const item of telemetry) {
      if ((item.ash_height_m ?? 0) > maxHeight) {
        maxHeight = item.ash_height_m ?? 0;
        maxVolcano = item.volcano_name;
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

    return { maxHeight, maxVolcano, highestCode };
  }, [capFeed]);

  if (!ready) {
    return (
      <div className="px-6 sm:px-8 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          ))}
        </div>
        <div className="h-56 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
          <div className="xl:col-span-7 h-[460px] rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
          <div className="xl:col-span-5 h-[460px] rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />
        </div>
      </div>
    );
  }

  const nearestVolcano = volcanoes[0];
  const nearestShelters = evacuationPoints.slice(0, 4);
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

  const publicApiOnline = Boolean(locationAwareness?.available || capFeed?.available);

  return (
    <div className="px-6 sm:px-8 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-8">
      {/* DASHBOARD HEADER & QUICK LOCATION SWITCHER */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-4 border-b border-[var(--border)]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                publicApiOnline
                  ? 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand)]/25'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: publicApiOnline ? '#2E7D32' : '#D97706' }}
              />
              {publicApiOnline
                ? 'MAGMA Public API Live · Geospatial + CAP v1.2'
                : 'Mode Snapshot · Menghubungkan MAGMA Public API'}
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              Sinkronisasi pukul {formatWibTime(capFeed?.fetched_at || lastUpdatedAt)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)] [text-wrap:balance]">
            {user ? `Pusat Pantauan Siaga, ${user.name}` : 'Dashboard Geohazard & Kesiapsiagaan'}
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-[68ch]">
            Visualisasi langsung dari API Publik PVMBG (Geospatial KRB, CAP VEN/VONA, &amp; WMS) yang diterjemahkan menjadi panduan tindakan keluarga.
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
            className="h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-2 text-sm font-bold text-[var(--text)] hover:border-[var(--brand)] active:scale-[0.98] transition-all"
          >
            <LocateFixed className="h-4 w-4 text-[var(--brand)]" />
            <span>{locatingGps ? 'Mencari...' : 'GPS'}</span>
          </button>

          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing || isOffline}
            className="h-11 px-4 rounded-xl bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white inline-flex items-center gap-2 text-sm font-bold disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </header>

      {/* ROW 1: 4 TELEMETRY KPI CARDS ALIGNED TO MAGMA PUBLIC API */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* KPI 1: Geohazard Location Awareness (Public Geospatial API) */}
        <div className="tb-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Zona KRB Titik Anda
            </span>
            <div className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
              <Compass className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[var(--text)] tabular-nums">
                {locationAwareness?.available
                  ? `${locationAwareness.risk_summary.active_zones_count}/4`
                  : '-'}
              </p>
              <span className="text-xs font-bold text-[var(--text-muted)]">zona bahaya</span>
            </div>
            <p className="text-sm text-[var(--text-muted)] truncate">
              {locationAwareness?.region?.kab_kota && locationAwareness?.region?.provinsi
                ? `${locationAwareness.region.kab_kota}, ${locationAwareness.region.provinsi}`
                : primaryLocation?.label || 'Memuat koordinat...'}
            </p>
          </div>
          <p
            className={`text-xs font-bold pt-3 border-t border-[var(--border)] ${
              locationAwareness?.risk_summary?.highest_risk === 'tinggi'
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-[var(--brand)]'
            }`}
          >
            {locationAwareness?.available
              ? `Risiko tertinggi: ${locationAwareness.risk_summary.highest_risk.replace('_', ' ')}`
              : 'Point-in-polygon PVMBG'}
          </p>
        </div>

        {/* KPI 2: Live CAP v1.2 Alerts (VEN + VONA) */}
        <div className="tb-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Feed CAP Live (VEN/VONA)
            </span>
            <div className="h-9 w-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-[#EF6C00] flex items-center justify-center">
              <Radio className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-extrabold text-[var(--text)] tabular-nums">
                {capFeed?.available ? capFeed.analytics.totals.total_entries : '-'}
              </p>
              <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                {capFeed?.available
                  ? `${capFeed.analytics.totals.ven_count} VEN · ${capFeed.analytics.totals.vona_count} VONA`
                  : 'Memuat feed...'}
              </span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              {capFeed?.available
                ? `Tersebar di ${capFeed.analytics.totals.unique_volcanoes_count} gunung api aktif`
                : 'Aliran Atom XML PVMBG'}
            </p>
          </div>
          <p className="text-xs font-bold text-[var(--text-muted)] pt-3 border-t border-[var(--border)]">
            <strong className="text-[var(--text)] tabular-nums">{capPolygons.length} poligon</strong> zona erupsi CAP terpetakan
          </p>
        </div>

        {/* KPI 3: Peak Ash Column & Highest VONA Code (Live CAP) */}
        <div className="tb-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Puncak Kolom Abu &amp; VONA
            </span>
            <div className="h-9 w-9 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
              <CloudFog className="h-4 w-4" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2.5">
              <p className="text-3xl font-extrabold text-[var(--text)] tabular-nums">
                {peakAshSummary.maxHeight > 0
                  ? `${peakAshSummary.maxHeight.toLocaleString('id-ID')} m`
                  : '-'}
              </p>
              {peakAshSummary.highestCode && (
                <span
                  className="text-[11px] font-extrabold px-2 py-0.5 rounded-md text-white"
                  style={{
                    backgroundColor:
                      peakAshSummary.highestCode === 'RED'
                        ? '#C62828'
                        : peakAshSummary.highestCode === 'ORANGE'
                        ? '#EF6C00'
                        : peakAshSummary.highestCode === 'YELLOW'
                        ? '#D97706'
                        : '#2E7D32',
                  }}
                >
                  {peakAshSummary.highestCode}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--text-muted)] truncate">
              {peakAshSummary.maxVolcano
                ? `Tercatat di G. ${peakAshSummary.maxVolcano} (di atas puncak)`
                : 'Belum ada observasi visual abu terbaru'}
            </p>
          </div>
          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--brand)]">
              Kode penerbangan tertinggi: {peakAshSummary.highestCode ?? '-'}
            </span>
          </div>
        </div>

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
              <p className="text-3xl font-extrabold text-[var(--text)] tabular-nums">
                {readinessPct}%
              </p>
              <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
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

      {/* ROW 2: LIVE GEOHAZARD LOCATION AWARENESS (4-DOMAIN PVMBG POINT-IN-POLYGON) */}
      <LocationAwarenessPanel
        data={locationAwareness}
        loading={isLoadingPublicApi}
        locationLabel={primaryLocation?.label}
      />

      {/* ROW 3: COMMAND SPLIT — ACTION CARD (7 COLS) + INTERACTIVE LIVE MAP WITH WMS & CAP POLYGONS (5 COLS) */}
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

        {/* Live Interactive Geohazard Mini-Map Widget (with Public WMS & CAP Polygons) */}
        <section className="xl:col-span-5 tb-card overflow-hidden flex flex-col min-h-[480px]">
          <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface)] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <MapIcon className="h-5 w-5 text-[var(--brand)] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-[var(--text)] truncate">
                    Peta Geohazard, CAP &amp; WMS
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    Poligon CAP PVMBG, radius bahaya, &amp; layer GeoServer WMS
                  </p>
                </div>
              </div>
              <Link
                href="/peta"
                className="h-9 px-3 rounded-xl bg-[var(--surface-subtle)] text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)] inline-flex items-center gap-1 transition-colors shrink-0"
              >
                <span>Peta Penuh</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Public WMS Toggle Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={handleToggleWms}
                aria-pressed={wmsEnabled}
                className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                  wmsEnabled
                    ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text)] border-[var(--border)] hover:border-[var(--brand)]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{wmsEnabled ? 'WMS Zonasi Jabar: Aktif' : 'Aktifkan Layer WMS PVMBG'}</span>
              </button>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                {mapLayers?.workspaces?.length
                  ? `Workspace: ${mapLayers.workspaces.join(', ')}`
                  : 'WMS v1.1.1'}
              </span>
            </div>
          </div>

          <div className="relative flex-1 min-h-[330px]">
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

          <div className="px-5 py-3.5 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 text-xs sm:text-sm">
            {selectedShelter ? (
              <>
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-[var(--text)] truncate">{selectedShelter.name}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate tabular-nums">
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
                  Klik poligon CAP, marker gunung, atau pin &quot;H&quot; untuk detail.
                </span>
                <span className="text-xs font-bold text-[var(--brand)] shrink-0 tabular-nums">
                  {evacuationPoints.length} Posko Aktif
                </span>
              </>
            )}
          </div>
        </section>
      </div>

      {/* ROW 4: LIVE CAP v1.2 TELEMETRY VISUALIZATIONS & INTERACTIVE ALERT STREAM */}
      <CapTelemetryPanel feed={capFeed} loading={isLoadingPublicApi} />

      {/* ROW 5: FULL-WIDTH VOLCANO STATUS TABLE */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[var(--text)]">
                Status Gunung Api Terpantau ({volcanoes.length})
              </h2>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand)]">
                Tersinkronisasi CAP Live
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Diurutkan dari jarak terdekat ke lokasi pantauan Anda. Daftar lengkap 127 gunung api &amp; VAR periodik tersedia melalui Private API v2.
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

      {/* ROW 6: GEMPA BUMI TERKINI (TRANSPARENT SOURCE BADGE FOR PRIVATE API UPGRADE) */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[var(--text)]">
                Kajian Gempa Bumi ({earthquakes.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)]">
                <Lock className="h-3 w-3" />
                Snapshot · Live via Private API <code className="font-mono">/api/v2/earthquake-tsunami</code>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Endpoint kajian gempa bumi &amp; tanggapan gerakan tanah real-time memerlukan kredensial Bearer Token PVMBG.
            </p>
          </div>
          <Link
            href="/peta"
            className="text-xs sm:text-sm font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
          >
            Lihat di Peta ›
          </Link>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {earthquakes.map((q) => (
            <Link
              key={q.id}
              href={`/gempa/${q.id}`}
              className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--brand)] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="h-12 w-12 rounded-xl flex items-center justify-center font-extrabold text-base text-white shrink-0 tabular-nums"
                  style={{
                    backgroundColor:
                      q.magnitude >= 5.0 || q.tsunami_potential ? '#C62828' : '#EF6C00',
                  }}
                >
                  {q.magnitude.toFixed(1)}
                </span>
                <div className="text-right">
                  <span className="block text-xs font-bold text-[var(--text)] tabular-nums whitespace-nowrap">
                    {q.distance_km !== undefined ? `${q.distance_km} km` : '-'}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)] whitespace-nowrap mt-0.5">
                    {formatRelativeMinutes(q.time)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="font-bold text-sm text-[var(--text)] leading-snug">
                  {q.region}
                </p>
                <p className="text-xs text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                  Kedalaman {q.depth_km} km
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-bold whitespace-nowrap ${
                    q.tsunami_potential ? 'text-[#C62828]' : 'text-[var(--brand)]'
                  }`}
                >
                  {q.tsunami_potential ? 'Potensi Tsunami' : 'Tanpa Tsunami'}
                </span>
                <span className="font-bold text-[var(--text-muted)] whitespace-nowrap">
                  Detail ›
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ROW 7: POSKO EVAKUASI TERDEKAT */}
      <section className="tb-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Posko Evakuasi Terdekat ({evacuationPoints.length})
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Titik pengungsian BPBD terdekat beserta kapasitas dan rute langsung.
            </p>
          </div>
          <Link
            href="/peta"
            className="text-xs sm:text-sm font-bold text-[var(--brand)] hover:underline whitespace-nowrap"
          >
            Semua Posko ›
          </Link>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {nearestShelters.map((shelter) => (
            <div
              key={shelter.id}
              className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] flex items-start justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <p className="font-bold text-sm sm:text-base text-[var(--text)]">
                  {shelter.name}
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {shelter.address}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[var(--text-muted)]">
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] whitespace-nowrap tabular-nums">
                    Kapasitas {shelter.capacity} orang
                  </span>
                  {shelter.contact_phone && (
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] whitespace-nowrap tabular-nums">
                      Telp {shelter.contact_phone}
                    </span>
                  )}
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${shelter.lat},${shelter.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 h-10 px-3.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums"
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

      {/* ROW 8: INLINE HOUSEHOLD PROFILE TUNER + DEMO SIMULATION & COMMUNITY WA */}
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
                  Sesuaikan komposisi keluarga agar rekomendasi Kartu Aksi &amp; Tas Siaga akurat.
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
                  <span className="w-6 text-center font-extrabold text-base tabular-nums">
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
                <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <h2 className="text-base font-extrabold text-[var(--text)]">
                  Simulasi Kenaikan Level &amp; Siaran Warga
                </h2>
              </div>
              {isSimulationActive && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200">
                  Simulasi Aktif
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Uji skenario perubahan status Gunung Semeru untuk melihat reaksi dashboard secara real-time, atau buat laporan situasi resmi untuk dibagikan ke grup WhatsApp RT/RW.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleQuickSim(3)}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 active:scale-[0.98] transition-transform"
                style={{ backgroundColor: '#EF6C00' }}
              >
                Semeru: Siaga
              </button>
              <button
                type="button"
                onClick={() => handleQuickSim(4)}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-50 active:scale-[0.98] transition-transform"
                style={{ backgroundColor: '#C62828' }}
              >
                Semeru: AWAS
              </button>
              <button
                type="button"
                onClick={() => exitSimulation()}
                disabled={simulating || isOffline}
                className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold border border-[var(--border)] bg-[var(--surface-subtle)] inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCommunityBrief}
              disabled={loadingBrief}
              className="w-full min-h-[46px] px-4 rounded-xl text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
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
