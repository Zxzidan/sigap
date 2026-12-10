import type {
  ActionCardData,
  AiSummaryData,
  AuthUser,
  CapAlertDetail,
  CapFeedPayload,
  Earthquake,
  HazardsPayload,
  HouseholdProfile,
  LocationAwarenessData,
  MagmaV2DashboardData,
  MapLayersData,
  Volcano,
} from './types';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:8000/api';

export const DEMO_TOKEN =
  process.env.NEXT_PUBLIC_DEMO_TOKEN || 'tangguh-bumi-demo-2026';

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string[]>;

  constructor(message: string, status: number, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = response.statusText || 'Permintaan gagal diproses.';
    let fieldErrors: Record<string, string[]> = {};
    try {
      const json = (await response.json()) as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (json.message) message = json.message;
      if (json.errors) fieldErrors = json.errors;
    } catch {
      // Fallback to status text
    }
    throw new ApiError(message, response.status, fieldErrors);
  }

  return response.json() as Promise<T>;
}

export async function fetchHazards(lat?: number | null, lng?: number | null): Promise<HazardsPayload> {
  const params = new URLSearchParams();
  if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetchJson<HazardsPayload>(`/hazards${qs}`);
}

export async function fetchLocationAwareness(
  lat: number,
  lng: number
): Promise<{ data: LocationAwarenessData }> {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
  });
  return fetchJson<{ data: LocationAwarenessData }>(
    `/magma/public/location-awareness?${params.toString()}`
  );
}

export async function fetchCapFeed(
  limit = 30,
  enrich = 12,
  sync = false
): Promise<{ data: CapFeedPayload }> {
  const params = new URLSearchParams({
    limit: String(limit),
    enrich: String(enrich),
  });
  if (sync) {
    params.set('sync', '1');
  }
  return fetchJson<{ data: CapFeedPayload }>(`/magma/public/cap-feed?${params.toString()}`);
}

export async function fetchCapAlertDetail(
  type: 'ven' | 'vona',
  identifier: string
): Promise<{ data: CapAlertDetail }> {
  return fetchJson<{ data: CapAlertDetail }>(
    `/magma/public/cap/${encodeURIComponent(type)}/${encodeURIComponent(identifier)}`
  );
}

export async function fetchMapLayers(): Promise<{ data: MapLayersData }> {
  return fetchJson<{ data: MapLayersData }>('/magma/public/map-layers');
}

export async function fetchMagmaV2Dashboard(
  period = 7
): Promise<{ data: MagmaV2DashboardData }> {
  return fetchJson<{ data: MagmaV2DashboardData }>(
    `/magma/v2/dashboard?period=${encodeURIComponent(String(period))}`
  );
}

export async function fetchVolcanoDetail(
  slug: string,
  lat?: number | null,
  lng?: number | null
): Promise<{ data: Volcano; ai_summary: AiSummaryData | null }> {
  const params = new URLSearchParams();
  if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetchJson(`/volcanoes/${encodeURIComponent(slug)}${qs}`);
}

export async function fetchEarthquakeDetail(
  id: string,
  lat?: number | null,
  lng?: number | null
): Promise<{
  data: Earthquake;
  guidance: { actions: string[]; tsunami_note: string };
}> {
  const params = new URLSearchParams();
  if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  return fetchJson(`/earthquakes/${encodeURIComponent(id)}${qs}`);
}

export async function fetchActionCard(
  lat: number | null,
  lng: number | null,
  household: HouseholdProfile
): Promise<{ data: ActionCardData }> {
  return fetchJson('/action-card', {
    method: 'POST',
    body: JSON.stringify({ lat, lng, household }),
  });
}

export async function subscribePush(payload: {
  endpoint: string;
  keys?: Record<string, string>;
  lat?: number;
  lng?: number;
  volcano_ids: string[];
  hazards: string[];
  min_magnitude: number;
  quiet_hours: [string, string] | null;
}): Promise<{ id: string; area_geohash: string; message: string }> {
  return fetchJson('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function unsubscribePush(id: string): Promise<{ message: string }> {
  return fetchJson(`/push/subscribe/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function simulateVolcanoLevel(
  volcano: string,
  level: 1 | 2 | 3 | 4
): Promise<{
  message: string;
  volcano: Volcano;
  notification: { title: string; body: string; matched_subscriptions: number };
}> {
  return fetchJson('/demo/simulate-level', {
    method: 'POST',
    headers: { 'X-Demo-Token': DEMO_TOKEN },
    body: JSON.stringify({ volcano, level }),
  });
}

export async function resetSimulation(): Promise<{ message: string }> {
  return fetchJson('/demo/reset', {
    method: 'POST',
    headers: { 'X-Demo-Token': DEMO_TOKEN },
  });
}

export async function fetchCommunityBrief(volcano = 'semeru'): Promise<{
  data: {
    volcano: string;
    level: number;
    level_label: string;
    is_simulated: boolean;
    generated_at: string;
    whatsapp_text: string;
    whatsapp_share_url: string;
  };
}> {
  return fetchJson(`/community/brief?volcano=${encodeURIComponent(volcano)}`);
}

export async function sendTelegramBotPreview(text: string): Promise<{
  ok: boolean;
  command: string;
  reply_text: string;
}> {
  return fetchJson('/bot/telegram', {
    method: 'POST',
    body: JSON.stringify({
      message: {
        chat: { id: 202601 },
        text,
      },
    }),
  });
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  role: 'warga' | 'relawan';
  password: string;
  password_confirmation: string;
}): Promise<{ user: AuthUser; token: string; message: string }> {
  return fetchJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string; message: string }> {
  return fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return fetchJson('/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function logoutAccount(token: string): Promise<{ message: string }> {
  return fetchJson('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateAccountProfile(
  token: string,
  payload: {
    name: string;
    email: string;
    role: 'warga' | 'relawan';
    phone?: string;
    region?: string;
  }
): Promise<{ user: AuthUser; message: string }> {
  return fetchJson('/auth/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function updateAccountPassword(
  token: string,
  payload: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }
): Promise<{ message: string }> {
  return fetchJson('/auth/password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}
