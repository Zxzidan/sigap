'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { Layers, List, Map as MapIcon, Search, Shield, Navigation } from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { EvacPointSheet } from '@/components/EvacPointSheet';
import { EarthquakeHazardRow, VolcanoHazardRow } from '@/components/HazardListItem';
import { getEvacuationPlan, saveEvacuationPlan } from '@/lib/db';
import type { EvacuationPoint } from '@/lib/types';

const DynamicMapView = dynamic(
  () => import('@/components/MapView').then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--text-muted)]">
        Memuat peta interaktif...
      </div>
    ),
  }
);

function MapPageInner() {
  const searchParams = useSearchParams();
  const focusSlug = searchParams.get('focus');
  const {
    volcanoes,
    earthquakes,
    evacuationPoints,
    primaryLocation,
    capFeed,
    mapLayers,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'volcano' | 'earthquake' | 'evacuation'>('all');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<EvacuationPoint | null>(null);
  const [savedShelterId, setSavedShelterId] = useState<number | null>(null);
  const [wmsEnabled, setWmsEnabled] = useState(false);
  const [focusCoords, setFocusCoords] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);

  useEffect(() => {
    getEvacuationPlan().then((plan) => setSavedShelterId(plan.savedShelterId));
  }, []);

  useEffect(() => {
    if (!selectedPoint && evacuationPoints.length > 0 && focusSlug) {
      const matched = evacuationPoints.find((p) => p.volcano_slug === focusSlug) ?? evacuationPoints[0];
      setSelectedPoint(matched);
    }
  }, [evacuationPoints, focusSlug, selectedPoint]);

  const filteredVolcanoes = useMemo(() => {
    if (!searchQuery.trim()) return volcanoes;
    const q = searchQuery.toLowerCase();
    return volcanoes.filter(
      (v) => v.name.toLowerCase().includes(q) || v.province.toLowerCase().includes(q)
    );
  }, [volcanoes, searchQuery]);

  const filteredEvacs = useMemo(() => {
    if (!searchQuery.trim()) return evacuationPoints;
    const q = searchQuery.toLowerCase();
    return evacuationPoints.filter(
      (p) => p.name.toLowerCase().includes(q) || p.district.toLowerCase().includes(q)
    );
  }, [evacuationPoints, searchQuery]);

  const handleSaveShelter = async (point: EvacuationPoint) => {
    const plan = await getEvacuationPlan();
    await saveEvacuationPlan({
      ...plan,
      meetingPoint: point.name,
      savedShelterId: point.id,
      savedShelterName: point.name,
      savedShelterAddress: point.address,
    });
    setSavedShelterId(point.id);
    showToast({
      title: 'Titik evakuasi disimpan ke Rencana Anda',
      body: `${point.name} kini tersedia offline di tab Rencana.`,
      tone: 'success',
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] w-full">
      {/* Top Filter & Accessibility Toggle Bar */}
      <div className="p-3 bg-[var(--surface)] border-b border-[var(--border)] space-y-2.5 z-10">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari gunung atau titik evakuasi..."
              aria-label="Cari gunung atau titik evakuasi"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'map' ? 'list' : 'map'))}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            {viewMode === 'map' ? <List className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
            <span>{viewMode === 'map' ? 'Tampilan daftar' : 'Tampilan peta'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'volcano', label: `Gunung Api (${filteredVolcanoes.length})` },
              { id: 'earthquake', label: `Gempa (${earthquakes.length})` },
              { id: 'evacuation', label: `Titik Evakuasi (${filteredEvacs.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[38px] px-3 rounded-full text-xs font-bold shrink-0 border transition-colors ${
                filter === item.id
                  ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                  : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const next = !wmsEnabled;
              setWmsEnabled(next);
              const featured = mapLayers?.featured_layers?.[0];
              if (next && featured) {
                setFocusCoords(featured.center);
              } else {
                setFocusCoords(null);
              }
            }}
            aria-pressed={wmsEnabled}
            className={`min-h-[38px] px-3 rounded-full text-xs font-bold shrink-0 border inline-flex items-center gap-1.5 transition-colors ${
              wmsEnabled
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--brand)]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{wmsEnabled ? 'WMS Zonasi PVMBG: Aktif' : 'Layer WMS PVMBG'}</span>
          </button>
        </div>
      </div>

      {/* Map OR Accessible List View */}
      {viewMode === 'map' ? (
        <div className="relative flex-1 min-h-0">
          <DynamicMapView
            volcanoes={filteredVolcanoes}
            earthquakes={earthquakes}
            evacuationPoints={filteredEvacs}
            userLocation={primaryLocation}
            filter={filter}
            focusSlug={focusSlug}
            focusCoords={focusCoords}
            capPolygons={capFeed?.analytics?.map_polygons ?? []}
            wmsOverlay={
              mapLayers?.wms_url
                ? {
                    enabled: wmsEnabled,
                    wmsUrl: mapLayers.wms_url,
                    layerName:
                      mapLayers.featured_layers?.[0]?.id ?? 'stakeholder_pvmbg:Jabar_Zonasi',
                  }
                : null
            }
            onSelectEvacPoint={(p) => setSelectedPoint(p)}
          />

          {/* Legend overlay */}
          <div className="absolute left-3 top-3 z-[500] rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] px-3 py-2 text-[11px] font-semibold shadow-md space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#C62828]" /> Awas ·
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#EF6C00]" /> Siaga ·
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F9A825]" /> Waspada ·
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#2E7D32]" /> Normal
            </div>
            <div className="text-[var(--text-muted)]">Ketuk pin &quot;H&quot; untuk detail shelter & rute evakuasi.</div>
          </div>

          <EvacPointSheet
            point={selectedPoint}
            onClose={() => setSelectedPoint(null)}
            onSaveToPlan={handleSaveShelter}
            savedId={savedShelterId}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {(filter === 'all' || filter === 'evacuation') && (
            <section className="space-y-2">
              <h2 className="text-base font-extrabold flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--brand)]" /> Titik Evakuasi Terdekat
              </h2>
              <div className="space-y-2.5">
                {filteredEvacs.map((point) => (
                  <div key={point.id} className="tb-card p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm sm:text-base">{point.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{point.address}</p>
                      </div>
                      {point.distance_km !== undefined && (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] shrink-0">
                          {point.distance_km} km
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Kapasitas {point.capacity} orang · {point.facilities.join(', ')}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tb-btn flex-1 text-white text-xs"
                        style={{ backgroundColor: 'var(--brand)' }}
                      >
                        <Navigation className="h-4 w-4" /> Rute
                      </a>
                      <button
                        type="button"
                        onClick={() => handleSaveShelter(point)}
                        className="tb-btn flex-1 border border-[var(--border)] bg-[var(--surface-subtle)] text-xs"
                      >
                        {savedShelterId === point.id ? 'Tersimpan' : 'Simpan ke rencana'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'volcano') && (
            <section className="space-y-2">
              <h2 className="text-base font-extrabold">Gunung Api</h2>
              <div className="tb-card overflow-hidden">
                {filteredVolcanoes.map((v) => (
                  <VolcanoHazardRow key={v.slug} volcano={v} />
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'earthquake') && (
            <section className="space-y-2">
              <h2 className="text-base font-extrabold">Gempa Bumi Terkini</h2>
              <div className="tb-card overflow-hidden">
                {earthquakes.map((q) => (
                  <EarthquakeHazardRow key={q.id} quake={q} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-center text-sm text-[var(--text-muted)]">Memuat peta...</div>
      }
    >
      <MapPageInner />
    </Suspense>
  );
}
