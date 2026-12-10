'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type {
  CapMapPolygon,
  Earthquake,
  EvacuationPoint,
  SavedLocation,
  Volcano,
} from '@/lib/types';

interface WmsOverlayConfig {
  enabled: boolean;
  wmsUrl: string;
  layerName: string;
}

interface MapViewProps {
  volcanoes: Volcano[];
  earthquakes: Earthquake[];
  evacuationPoints: EvacuationPoint[];
  userLocation: SavedLocation | null;
  filter: 'all' | 'volcano' | 'earthquake' | 'evacuation';
  focusSlug?: string | null;
  focusCoords?: { lat: number; lng: number; zoom?: number } | null;
  capPolygons?: CapMapPolygon[];
  wmsOverlay?: WmsOverlayConfig | null;
  onSelectEvacPoint: (point: EvacuationPoint) => void;
}

function capPolygonColor(levelNumber: number): string {
  if (levelNumber >= 4) return '#C62828';
  if (levelNumber === 3) return '#EF6C00';
  if (levelNumber === 2) return '#D97706';
  return '#1F5F5B';
}

export function MapView({
  volcanoes,
  earthquakes,
  evacuationPoints,
  userLocation,
  filter,
  focusSlug,
  focusCoords,
  capPolygons = [],
  wmsOverlay = null,
  onSelectEvacPoint,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const wmsLayerRef = useRef<L.TileLayer.WMS | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [-8.1077, 112.9224];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 10,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors · Data bahaya: MAGMA PVMBG',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      wmsLayerRef.current = null;
    };
  }, []);

  // Manage Public PVMBG GeoServer WMS Overlay (version 1.1.1 + tiled=true per MAGMA docs)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (wmsLayerRef.current) {
      map.removeLayer(wmsLayerRef.current);
      wmsLayerRef.current = null;
    }

    if (wmsOverlay?.enabled && wmsOverlay.wmsUrl && wmsOverlay.layerName) {
      const wmsOptions = {
        layers: wmsOverlay.layerName,
        format: 'image/png',
        transparent: true,
        version: '1.1.1',
        tiled: true,
        opacity: 0.72,
        attribution: 'Zonasi WMS: PVMBG GeoServer',
      } as L.WMSOptions & { tiled: boolean };

      const wmsLayer = L.tileLayer.wms(wmsOverlay.wmsUrl, wmsOptions);
      wmsLayer.addTo(map);
      wmsLayerRef.current = wmsLayer;
    }
  }, [wmsOverlay?.enabled, wmsOverlay?.wmsUrl, wmsOverlay?.layerName]);

  // Focus on explicit coordinates when requested (e.g., WMS Jabar preview)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoords) return;
    map.setView([focusCoords.lat, focusCoords.lng], focusCoords.zoom ?? 10, { animate: true });
  }, [focusCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Real PVMBG CAP VEN Hazard Polygons (Public CAP v1.2 XML)
    if ((filter === 'all' || filter === 'volcano') && capPolygons.length > 0) {
      capPolygons.forEach((capPoly) => {
        const stroke = capPolygonColor(capPoly.level_number);
        capPoly.polygons.forEach((ring) => {
          if (ring.length < 3) return;
          L.polygon(ring, {
            color: stroke,
            fillColor: stroke,
            fillOpacity: 0.2,
            weight: 2,
          })
            .bindPopup(
              `<div style="min-width:170px">
                <strong>Poligon Bahaya CAP: G. ${capPoly.volcano_name}</strong><br/>
                <span style="color:${stroke};font-weight:700">${capPoly.alert_level ?? 'Aktif'}</span><br/>
                <span style="font-size:12px">${capPoly.area_desc ?? ''}</span>
              </div>`
            )
            .addTo(group);
        });
      });
    }

    // User location marker
    if (userLocation) {
      const userIcon = L.divIcon({
        className: 'tb-user-marker',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#1F5F5B;border:3px solid #ffffff;box-shadow:0 0 0 5px rgba(31,95,91,0.28);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .bindPopup(`<strong>Lokasi Anda</strong><br/>${userLocation.label}`)
        .addTo(group);
    }

    // Volcanoes + Danger Radius Circles
    if (filter === 'all' || filter === 'volcano') {
      volcanoes.forEach((v) => {
        L.circle([v.lat, v.lng], {
          radius: v.danger_radius_km * 1000,
          color: v.level_color,
          fillColor: v.level_color,
          fillOpacity: v.level >= 3 ? 0.2 : 0.11,
          weight: 2,
          dashArray: v.level >= 3 ? undefined : '6 4',
        }).addTo(group);

        const icon = L.divIcon({
          className: 'tb-volcano-marker',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;background:${v.level_color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);color:${v.level === 2 ? '#14202B' : '#FFFFFF'};font-weight:800;font-size:14px;">▲</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        L.marker([v.lat, v.lng], { icon })
          .bindPopup(
            `<div style="min-width:170px">
              <strong>${v.name}</strong><br/>
              <span style="color:${v.level_color};font-weight:700">${v.level_roman} (${v.level_label})</span><br/>
              Radius bahaya: ${v.danger_radius_km} km<br/>
              ${v.vona_code ? `VONA: <strong>${v.vona_code}</strong><br/>` : ''}
              <a href="/gunung/${v.slug}" style="color:#1F5F5B;font-weight:700;text-decoration:underline">Lihat detail & rekomendasi →</a>
            </div>`
          )
          .addTo(group);
      });
    }

    // Earthquakes (size scales with magnitude)
    if (filter === 'all' || filter === 'earthquake') {
      earthquakes.forEach((q) => {
        const radiusPx = Math.max(8, Math.min(22, q.magnitude * 3.5));
        const color = q.tsunami_potential || q.magnitude >= 5.0 ? '#C62828' : '#EF6C00';
        L.circleMarker([q.lat, q.lng], {
          radius: radiusPx,
          color,
          fillColor: color,
          fillOpacity: 0.35,
          weight: 2,
        })
          .bindPopup(
            `<div>
              <strong>Gempa M${q.magnitude.toFixed(1)}</strong><br/>
              ${q.region}<br/>
              Kedalaman: ${q.depth_km} km<br/>
              <a href="/gempa/${q.id}" style="color:#1F5F5B;font-weight:700;text-decoration:underline">Lihat panduan gempa →</a>
            </div>`
          )
          .addTo(group);
      });
    }

    // Evacuation Shelters
    if (filter === 'all' || filter === 'evacuation') {
      evacuationPoints.forEach((p) => {
        const shelterIcon = L.divIcon({
          className: 'tb-shelter-marker',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:#1F5F5B;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);color:#fff;font-weight:800;font-size:13px;">H</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const marker = L.marker([p.lat, p.lng], { icon: shelterIcon }).addTo(group);
        marker.on('click', () => onSelectEvacPoint(p));
      });
    }

    if (focusSlug && !focusCoords) {
      const target = volcanoes.find((v) => v.slug === focusSlug);
      if (target) {
        map.setView([target.lat, target.lng], 11, { animate: true });
      }
    }
  }, [
    volcanoes,
    earthquakes,
    evacuationPoints,
    userLocation,
    filter,
    focusSlug,
    focusCoords,
    capPolygons,
    onSelectEvacPoint,
  ]);

  const handleRecenter = () => {
    if (!mapRef.current) return;
    if (userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 11, { animate: true });
    } else {
      mapRef.current.setView([-8.1077, 112.9224], 10, { animate: true });
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" aria-label="Peta kebencanaan interaktif" />
      <button
        type="button"
        onClick={handleRecenter}
        aria-label="Pusatkan peta ke lokasi saya"
        className="absolute right-3 bottom-4 z-[500] h-10 px-3.5 rounded-xl bg-[var(--surface)]/95 border border-[var(--border)] shadow-lg text-xs font-bold text-[var(--text)] hover:border-[var(--brand)] transition-colors"
      >
        ◎ Lokasi saya
      </button>
    </div>
  );
}
