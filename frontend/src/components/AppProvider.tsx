'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchActionCard,
  fetchCapFeed,
  fetchCurrentUser,
  fetchHazards,
  fetchLocationAwareness,
  fetchMagmaV2Dashboard,
  fetchMapLayers,
  loginAccount,
  logoutAccount,
  registerAccount,
  resetSimulation as apiResetSimulation,
  simulateVolcanoLevel as apiSimulateVolcanoLevel,
  updateAccountPassword,
  updateAccountProfile,
} from '@/lib/api';
import {
  clearAllLocalData,
  db,
  DEFAULT_PROFILE,
  getUserProfile,
  saveUserProfile,
} from '@/lib/db';
import { PRESET_LOCATIONS } from '@/lib/geo';
import { generateOfflineActionCard } from '@/lib/risk-engine';
import type {
  ActionCardData,
  AuthUser,
  CapFeedPayload,
  Earthquake,
  EvacuationPoint,
  LocationAwarenessData,
  MagmaV2DashboardData,
  MapLayersData,
  SavedLocation,
  UserProfile,
  Volcano,
} from '@/lib/types';

const AUTH_TOKEN_KEY = 'tb_auth_token';
const AUTH_USER_KEY = 'tb_auth_user';

export interface ToastNotice {
  id: number;
  title: string;
  body?: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
}

interface AppContextValue {
  ready: boolean;
  user: AuthUser | null;
  authToken: string | null;
  profile: UserProfile;
  primaryLocation: SavedLocation | null;
  volcanoes: Volcano[];
  earthquakes: Earthquake[];
  evacuationPoints: EvacuationPoint[];
  actionCard: ActionCardData | null;
  locationAwareness: LocationAwarenessData | null;
  capFeed: CapFeedPayload | null;
  mapLayers: MapLayersData | null;
  magmaV2Dashboard: MagmaV2DashboardData | null;
  isLoadingPublicApi: boolean;
  isOffline: boolean;
  apiError: string | null;
  lastUpdatedAt: string | null;
  isSimulationActive: boolean;
  isRefreshing: boolean;
  toast: ToastNotice | null;
  dismissToast: () => void;
  showToast: (notice: Omit<ToastNotice, 'id'>) => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    role: 'warga' | 'relawan';
    password: string;
    password_confirmation: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateAccount: (payload: {
    name: string;
    email: string;
    role: 'warga' | 'relawan';
    phone?: string;
    region?: string;
  }) => Promise<AuthUser>;
  changePassword: (payload: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) => Promise<void>;
  updateProfile: (updater: (prev: UserProfile) => UserProfile) => Promise<void>;
  refreshData: () => Promise<void>;
  triggerSimulation: (volcanoSlug: string, level: 1 | 2 | 3 | 4) => Promise<void>;
  exitSimulation: () => Promise<void>;
  wipeAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [volcanoes, setVolcanoes] = useState<Volcano[]>([]);
  const [earthquakes, setEarthquakes] = useState<Earthquake[]>([]);
  const [evacuationPoints, setEvacuationPoints] = useState<EvacuationPoint[]>([]);
  const [actionCard, setActionCard] = useState<ActionCardData | null>(null);
  const [locationAwareness, setLocationAwareness] = useState<LocationAwarenessData | null>(null);
  const [capFeed, setCapFeed] = useState<CapFeedPayload | null>(null);
  const [mapLayers, setMapLayers] = useState<MapLayersData | null>(null);
  const [magmaV2Dashboard, setMagmaV2Dashboard] = useState<MagmaV2DashboardData | null>(null);
  const [isLoadingPublicApi, setIsLoadingPublicApi] = useState(false);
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
    profile.locations.find((loc) => loc.isPrimary) ??
    profile.locations[0] ??
    PRESET_LOCATIONS[0];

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
        activeProfile.locations.find((l) => l.isPrimary) ??
        activeProfile.locations[0] ??
        PRESET_LOCATIONS[0];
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
      setIsLoadingPublicApi(true);
      try {
        const publicApiPromises = Promise.allSettled([
          lat !== null && lng !== null
            ? fetchLocationAwareness(lat, lng)
            : Promise.resolve(null),
          fetchCapFeed(30, 12, false),
          fetchMapLayers(),
          fetchMagmaV2Dashboard(7),
        ]);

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

        const [locResult, capResult, layersResult, v2Result] = await publicApiPromises;
        if (locResult.status === 'fulfilled' && locResult.value) {
          setLocationAwareness(locResult.value.data);
        }
        if (capResult.status === 'fulfilled') {
          setCapFeed(capResult.value.data);
        }
        if (layersResult.status === 'fulfilled') {
          setMapLayers(layersResult.value.data);
        }
        if (v2Result.status === 'fulfilled') {
          setMagmaV2Dashboard(v2Result.value.data);
        }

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
        setIsLoadingPublicApi(false);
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

  // Restore auth session from localStorage and verify with /api/auth/me when online
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const savedUserRaw = window.localStorage.getItem(AUTH_USER_KEY);
    if (savedToken) {
      setAuthToken(savedToken);
      if (savedUserRaw) {
        try {
          setUser(JSON.parse(savedUserRaw) as AuthUser);
        } catch {
          // Ignore malformed cache
        }
      }
      if (navigator.onLine) {
        fetchCurrentUser(savedToken)
          .then((res) => {
            setUser(res.user);
            window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
          })
          .catch(() => {
            window.localStorage.removeItem(AUTH_TOKEN_KEY);
            window.localStorage.removeItem(AUTH_USER_KEY);
            setAuthToken(null);
            setUser(null);
          });
      }
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await loginAccount({ email, password });
      setUser(res.user);
      setAuthToken(res.token);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTH_TOKEN_KEY, res.token);
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
      }
      showToast({
        title: `Selamat datang kembali, ${res.user.name}`,
        tone: 'success',
      });
      return res.user;
    },
    [showToast]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      role: 'warga' | 'relawan';
      password: string;
      password_confirmation: string;
    }): Promise<AuthUser> => {
      const res = await registerAccount(payload);
      setUser(res.user);
      setAuthToken(res.token);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTH_TOKEN_KEY, res.token);
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
      }
      showToast({
        title: `Akun berhasil dibuat. Selamat datang, ${res.user.name}`,
        tone: 'success',
      });
      return res.user;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    if (authToken) {
      await logoutAccount(authToken).catch(() => {});
    }
    setUser(null);
    setAuthToken(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
    }
    showToast({
      title: 'Anda telah keluar dari akun',
      tone: 'info',
    });
  }, [authToken, showToast]);

  const updateAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      role: 'warga' | 'relawan';
      phone?: string;
      region?: string;
    }): Promise<AuthUser> => {
      if (!authToken) {
        throw new Error('Silakan masuk terlebih dahulu untuk mengubah profil akun.');
      }
      const res = await updateAccountProfile(authToken, payload);
      setUser(res.user);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
      }
      showToast({
        title: 'Profil akun berhasil diperbarui',
        tone: 'success',
      });
      return res.user;
    },
    [authToken, showToast]
  );

  const changePassword = useCallback(
    async (payload: {
      current_password: string;
      password: string;
      password_confirmation: string;
    }): Promise<void> => {
      if (!authToken) {
        throw new Error('Silakan masuk terlebih dahulu untuk mengubah kata sandi.');
      }
      await updateAccountPassword(authToken, payload);
      showToast({
        title: 'Kata sandi berhasil diperbarui',
        tone: 'success',
      });
    },
    [authToken, showToast]
  );

  const wipeAllData = useCallback(async () => {
    if (authToken) {
      await logoutAccount(authToken).catch(() => {});
    }
    await clearAllLocalData();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
    }
    setUser(null);
    setAuthToken(null);
    setProfile(DEFAULT_PROFILE);
    setActionCard(null);
    showToast({
      title: 'Semua data lokal berhasil dihapus',
      body: 'Lokasi, profil siaga, rencana, dan checklist telah dibersihkan dari perangkat.',
      tone: 'info',
    });
  }, [authToken, showToast]);

  return (
    <AppContext.Provider
      value={{
        ready,
        user,
        authToken,
        profile,
        primaryLocation,
        volcanoes,
        earthquakes,
        evacuationPoints,
        actionCard,
        locationAwareness,
        capFeed,
        mapLayers,
        magmaV2Dashboard,
        isLoadingPublicApi,
        isOffline,
        apiError,
        lastUpdatedAt,
        isSimulationActive,
        isRefreshing,
        toast,
        dismissToast,
        showToast,
        login,
        register,
        logout,
        updateAccount,
        changePassword,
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
