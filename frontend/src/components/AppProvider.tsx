'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchActionCard,
  fetchHazards,
  resetSimulation as apiResetSimulation,
  simulateVolcanoLevel as apiSimulateVolcanoLevel,
} from '@/lib/api';
import {
  clearAllLocalData,
  db,
  DEFAULT_PROFILE,
  getUserProfile,
  saveUserProfile,
} from '@/lib/db';
import { generateOfflineActionCard } from '@/lib/risk-engine';
import type {
  ActionCardData,
  Earthquake,
  EvacuationPoint,
  SavedLocation,
  UserProfile,
  Volcano,
} from '@/lib/types';

export interface ToastNotice {
  id: number;
  title: string;
  body?: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
}

interface AppContextValue {
  ready: boolean;
  profile: UserProfile;
  primaryLocation: SavedLocation | null;
  volcanoes: Volcano[];
  earthquakes: Earthquake[];
  evacuationPoints: EvacuationPoint[];
  actionCard: ActionCardData | null;
  isOffline: boolean;
  apiError: string | null;
  lastUpdatedAt: string | null;
  isSimulationActive: boolean;
  isRefreshing: boolean;
  toast: ToastNotice | null;
  dismissToast: () => void;
  showToast: (notice: Omit<ToastNotice, 'id'>) => void;
  updateProfile: (updater: (prev: UserProfile) => UserProfile) => Promise<void>;
  refreshData: () => Promise<void>;
  triggerSimulation: (volcanoSlug: string, level: 1 | 2 | 3 | 4) => Promise<void>;
  exitSimulation: () => Promise<void>;
  wipeAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [volcanoes, setVolcanoes] = useState<Volcano[]>([]);
  const [earthquakes, setEarthquakes] = useState<Earthquake[]>([]);
  const [evacuationPoints, setEvacuationPoints] = useState<EvacuationPoint[]>([]);
  const [actionCard, setActionCard] = useState<ActionCardData | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [isSimulationActive, setIsSimulationActive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    setToast({ ...notice, id: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Apply accessibility classes (dark mode, large text, high contrast) to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', profile.accessibility.darkMode);
    root.classList.toggle('large-text', profile.accessibility.largeText);
    root.classList.toggle('high-contrast', profile.accessibility.highContrast);
  }, [profile.accessibility]);

  // Register Service Worker for offline PWA support
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const primaryLocation =
    profile.locations.find((loc) => loc.isPrimary) ?? profile.locations[0] ?? null;

  const loadFromCache = useCallback(async () => {
    const [cachedProfile, cachedVolcanoes, cachedQuakes, cachedEvacs, cachedMeta] =
      await Promise.all([
        getUserProfile(),
        db.volcanoes.toArray(),
        db.earthquakes.toArray(),
        db.evacuationPoints.toArray(),
        db.meta.get('snapshot'),
      ]);

    setProfile(cachedProfile);
    if (cachedVolcanoes.length > 0) setVolcanoes(cachedVolcanoes);
    if (cachedQuakes.length > 0) setEarthquakes(cachedQuakes);
    if (cachedEvacs.length > 0) setEvacuationPoints(cachedEvacs);
    if (cachedMeta) {
      setLastUpdatedAt(cachedMeta.lastUpdatedAt);
      setActionCard(cachedMeta.actionCard);
      setIsSimulationActive(cachedMeta.isSimulationActive);
    }
    return { cachedProfile, cachedVolcanoes };
  }, []);

  const syncWithApi = useCallback(
    async (activeProfile: UserProfile, fallbackVolcanoes?: Volcano[]) => {
      const loc =
        activeProfile.locations.find((l) => l.isPrimary) ?? activeProfile.locations[0] ?? null;
      const lat = loc?.lat ?? null;
      const lng = loc?.lng ?? null;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        const vols = fallbackVolcanoes ?? (await db.volcanoes.toArray());
        const offlineCard = generateOfflineActionCard(lat, lng, activeProfile.household, vols);
        setActionCard((prev) => prev ?? offlineCard);
        return;
      }

      setIsRefreshing(true);
      try {
        const [hazardsRes, cardRes] = await Promise.all([
          fetchHazards(lat, lng),
          fetchActionCard(lat, lng, activeProfile.household),
        ]);

        setVolcanoes(hazardsRes.volcanoes);
        setEarthquakes(hazardsRes.earthquakes);
        setEvacuationPoints(hazardsRes.evacuation_points);
        setActionCard(cardRes.data);
        setIsSimulationActive(hazardsRes.meta.is_simulation_active);
        setLastUpdatedAt(hazardsRes.meta.fetched_at);
        setApiError(null);
        setIsOffline(false);

        await Promise.all([
          db.volcanoes.clear().then(() => db.volcanoes.bulkPut(hazardsRes.volcanoes)),
          db.earthquakes.clear().then(() => db.earthquakes.bulkPut(hazardsRes.earthquakes)),
          db.evacuationPoints
            .clear()
            .then(() => db.evacuationPoints.bulkPut(hazardsRes.evacuation_points)),
          db.meta.put({
            id: 'snapshot',
            lastUpdatedAt: hazardsRes.meta.fetched_at,
            actionCard: cardRes.data,
            isSimulationActive: hazardsRes.meta.is_simulation_active,
          }),
        ]);
      } catch {
        setApiError('Sumber sedang tidak dapat dijangkau. Menampilkan data terakhir.');
        const vols = fallbackVolcanoes ?? (await db.volcanoes.toArray());
        const fallbackCard = generateOfflineActionCard(lat, lng, activeProfile.household, vols);
        setActionCard((prev) => prev ?? fallbackCard);
      } finally {
        setIsRefreshing(false);
      }
    },
    []
  );

  // Initial boot: cache-first (stale-while-revalidate) so UI never shows blank screen
  useEffect(() => {
    let mounted = true;
    (async () => {
      const { cachedProfile, cachedVolcanoes } = await loadFromCache();
      if (!mounted) return;
      setReady(true);
      await syncWithApi(cachedProfile, cachedVolcanoes);
    })();
    return () => {
      mounted = false;
    };
  }, [loadFromCache, syncWithApi]);

  // Listen to browser online/offline transitions
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      showToast({
        title: 'Koneksi terputus — Mode Offline aktif',
        body: 'Data terakhir, rencana evakuasi, dan checklist tetap bisa dibuka.',
        tone: 'warning',
      });
    };
    const handleOnline = () => {
      setIsOffline(false);
      syncWithApi(profile).then(() => {
        showToast({
          title: 'Koneksi kembali — Data diperbarui',
          tone: 'success',
        });
      });
    };

    if (typeof window !== 'undefined') {
      setIsOffline(!navigator.onLine);
      window.addEventListener('offline', handleOffline);
      window.addEventListener('online', handleOnline);
      return () => {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
      };
    }
  }, [profile, showToast, syncWithApi]);

  const updateProfile = useCallback(
    async (updater: (prev: UserProfile) => UserProfile) => {
      const next = updater(profile);
      setProfile(next);
      await saveUserProfile(next);
      await syncWithApi(next);
    },
    [profile, syncWithApi]
  );

  const refreshData = useCallback(async () => {
    await syncWithApi(profile);
  }, [profile, syncWithApi]);

  const triggerSimulation = useCallback(
    async (volcanoSlug: string, level: 1 | 2 | 3 | 4) => {
      const res = await apiSimulateVolcanoLevel(volcanoSlug, level);
      await syncWithApi(profile);
      showToast({
        title: res.notification.title,
        body: res.notification.body,
        tone: level >= 4 ? 'danger' : 'warning',
      });
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(res.notification.title, {
          body: res.notification.body,
          icon: '/icons/icon-192.svg',
        });
      }
    },
    [profile, showToast, syncWithApi]
  );

  const exitSimulation = useCallback(async () => {
    await apiResetSimulation();
    await syncWithApi(profile);
    showToast({
      title: 'Mode simulasi dihentikan',
      body: 'Status gunung api dikembalikan ke data baseline MAGMA.',
      tone: 'info',
    });
  }, [profile, showToast, syncWithApi]);

  const wipeAllData = useCallback(async () => {
    await clearAllLocalData();
    setProfile(DEFAULT_PROFILE);
    setActionCard(null);
    showToast({
      title: 'Semua data lokal berhasil dihapus',
      body: 'Lokasi, profil siaga, rencana, dan checklist telah dibersihkan dari perangkat.',
      tone: 'info',
    });
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        ready,
        profile,
        primaryLocation,
        volcanoes,
        earthquakes,
        evacuationPoints,
        actionCard,
        isOffline,
        apiError,
        lastUpdatedAt,
        isSimulationActive,
        isRefreshing,
        toast,
        dismissToast,
        showToast,
        updateProfile,
        refreshData,
        triggerSimulation,
        exitSimulation,
        wipeAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
