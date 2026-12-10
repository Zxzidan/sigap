export type HazardType = 'VOLCANO' | 'EARTHQUAKE' | 'TSUNAMI' | 'LANDSLIDE';
export type VolcanoLevel = 0 | 1 | 2 | 3 | 4;

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'warga' | 'relawan';
  phone?: string | null;
  region?: string | null;
  created_at?: string | null;
}

export interface SavedLocation {
  id: string;
  label: string;
  lat: number;
  lng: number;
  isPrimary?: boolean;
}

export interface HouseholdProfile {
  members: number;
  elderly: number;
  children: number;
  disability: boolean;
  pets: boolean;
  vehicle: 'none' | 'motor' | 'car';
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation?: string;
}

export interface NotificationSettings {
  enabled: boolean;
  subscriptionId?: string;
  hazards: HazardType[];
  volcanoIds: string[];
  minMagnitude: number;
  quietHours: [string, string] | null;
}

export interface AccessibilitySettings {
  largeText: boolean;
  highContrast: boolean;
  darkMode: boolean;
  language: 'id' | 'jv' | 'su';
}

export interface UserProfile {
  id: 'default';
  onboarded: boolean;
  locations: SavedLocation[];
  household: HouseholdProfile;
  emergencyContacts: EmergencyContact[];
  notif: NotificationSettings;
  accessibility: AccessibilitySettings;
}

export interface EvacuationPoint {
  id: number;
  volcano_id: number | null;
  volcano_slug?: string | null;
  name: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number;
  facilities: string[];
  contact_phone: string | null;
  source: string;
  distance_km?: number;
}

export interface VolcanoStatusHistory {
  level: number;
  label: string;
  date: string;
  note: string;
}

export interface Volcano {
  id: string;
  slug: string;
  name: string;
  province: string;
  elevation_m: number | null;
  lat: number;
  lng: number;
  level: VolcanoLevel;
  level_label: string;
  level_roman: string;
  level_color: string;
  danger_radius_km: number;
  vona_code: string | null;
  level_updated_at: string | null;
  report_text: string | null;
  recommendations: string[];
  status_history: VolcanoStatusHistory[];
  source_url: string;
  fetched_at: string | null;
  is_simulated: boolean;
  distance_km?: number;
  evacuation_points?: EvacuationPoint[];
}

export interface Earthquake {
  id: string;
  external_id: string;
  time: string;
  lat: number;
  lng: number;
  magnitude: number;
  depth_km: number;
  region: string;
  tsunami_potential: boolean;
  felt_report: string | null;
  source_url: string;
  fetched_at: string | null;
  distance_km?: number;
}

export interface ActionCardData {
  hazard: HazardType;
  subject_id: string;
  subject_name: string;
  level: VolcanoLevel;
  level_label: string;
  distance_km: number | null;
  danger_radius_km: number | null;
  in_danger_zone: boolean;
  is_critical: boolean;
  is_simulated: boolean;
  headline: string;
  meaning: string;
  actions: string[];
  prepare: string[];
  official_recommendations: string[];
  nearest_evacuation_point: EvacuationPoint | null;
  primary_cta: { label: string; href: string };
  source: { name: string; url: string; updated_at: string };
  generated_by: 'template' | 'template+ai';
  disclaimer: string;
}

export interface AiSummaryData {
  summary: string;
  cached: boolean;
  validated: boolean;
  model: string;
  badge: string;
  fallback_used: boolean;
}

export interface EvacuationPlan {
  id: 'default';
  meetingPoint: string;
  routeNotes: string;
  savedShelterId: number | null;
  savedShelterName: string;
  savedShelterAddress: string;
  updatedAt: string;
}

export interface HazardsPayload {
  volcanoes: Volcano[];
  earthquakes: Earthquake[];
  evacuation_points: EvacuationPoint[];
  meta: {
    is_simulation_active: boolean;
    private_api_active?: boolean;
    fetched_at: string;
    source: string;
  };
}

export interface LocationAwarenessData {
  available: boolean;
  source: string;
  endpoint: string;
  fetched_at: string;
  error: string | null;
  reason?: string;
  coordinates: { lat: number; lng: number };
  region: {
    provinsi: string | null;
    kab_kota: string | null;
  };
  hazards: {
    volcano: {
      name: string | null;
      krb_level: number | null;
      krb_label: string;
      remark: string | null;
    } | null;
    volcano_advisory: {
      name: string | null;
      remark: string | null;
      is_provisional: boolean;
    } | null;
    ground_movement: {
      level: string | null;
      description: string | null;
      area: string | null;
      zone: string | null;
    } | null;
    earthquake: {
      class: string | null;
      mmi_description: string | null;
      krb_id: string | null;
    } | null;
    tsunami: {
      level: string | null;
      area: string | null;
      year: string | null;
    } | null;
  };
  risk_summary: {
    active_zones_count: number;
    highest_risk: 'tinggi' | 'menengah' | 'rendah' | 'tidak_terpetakan';
    has_volcano_krb: boolean;
    has_ground_movement: boolean;
    has_earthquake_krb: boolean;
    has_tsunami_krb: boolean;
  };
}

export type AviationColorCode = 'RED' | 'ORANGE' | 'YELLOW' | 'GREEN';

export interface CapAlertDetail {
  identifier: string;
  type: 'ven' | 'vona';
  sent: string | null;
  effective: string | null;
  expires: string | null;
  event: string;
  urgency: string;
  severity: string;
  certainty: string;
  sender_name: string;
  headline: string;
  volcano_name: string;
  area_desc: string | null;
  description: string;
  instructions: string[];
  web: string | null;
  alert_level: string | null;
  level_number: number | null;
  notice_number: string | null;
  aviation_color_code: AviationColorCode | null;
  previous_color_code: AviationColorCode | null;
  ash_height_m: number | null;
  ash_color: string | null;
  ash_direction: string | null;
  ash_intensity: string | null;
  amplitude_mm: number | null;
  duration_s: number | null;
  smithsonian_id: string | null;
  lat: number | null;
  lng: number | null;
  circle_radius_km: number | null;
  polygons: [number, number][][];
}

export interface CapAlertEntry {
  urn: string;
  type: 'ven' | 'vona';
  identifier: string;
  title: string;
  volcano_name: string;
  event: string;
  status_text: string;
  alert_level: string | null;
  level_number: number | null;
  aviation_color_code: AviationColorCode | null;
  updated_at: string | null;
  summary: string;
  detail_url: string;
  enriched: boolean;
  detail: CapAlertDetail | null;
}

export interface CapVolcanoActivity {
  volcano_name: string;
  area_desc: string | null;
  smithsonian_id: string | null;
  lat: number | null;
  lng: number | null;
  ven_count: number;
  vona_count: number;
  total_alerts: number;
  latest_level_number: number | null;
  latest_alert_level: string | null;
  latest_aviation_color: AviationColorCode | null;
  max_ash_height_m: number | null;
  max_amplitude_mm: number | null;
  latest_updated_at: string | null;
}

export interface CapEruptionTelemetry {
  identifier: string;
  type: 'ven' | 'vona';
  volcano_name: string;
  sent: string | null;
  ash_height_m: number | null;
  ash_color: string | null;
  ash_direction: string | null;
  ash_intensity: string | null;
  amplitude_mm: number | null;
  duration_s: number | null;
  aviation_color_code: AviationColorCode | null;
  alert_level: string | null;
  level_number: number | null;
}

export interface CapMapPolygon {
  identifier: string;
  volcano_name: string;
  area_desc: string | null;
  alert_level: string | null;
  level_number: number;
  polygons: [number, number][][];
}

export interface CapFeedAnalytics {
  totals: {
    total_entries: number;
    ven_count: number;
    vona_count: number;
    unique_volcanoes_count: number;
  };
  aviation_by_alert: Record<AviationColorCode, number>;
  aviation_by_volcano: Record<AviationColorCode, number>;
  volcano_activity: CapVolcanoActivity[];
  ash_direction_counts: Record<string, number>;
  eruption_telemetry: CapEruptionTelemetry[];
  map_polygons: CapMapPolygon[];
}

export interface CapFeedPayload {
  available: boolean;
  source: string;
  endpoint: string;
  feed_title: string;
  feed_updated_at: string | null;
  fetched_at: string;
  error: string | null;
  reason?: string;
  analytics: CapFeedAnalytics;
  alerts: CapAlertEntry[];
}

export interface MapLayersData {
  available: boolean;
  source: string;
  endpoint: string;
  wms_url: string;
  wms_version: string;
  tiled: boolean;
  workspaces: string[];
  layers: string[];
  featured_layers: {
    id: string;
    label: string;
    workspace: string;
    center: { lat: number; lng: number; zoom: number };
  }[];
  fetched_at: string;
}

export interface VolcanoLevelAggregate {
  level: number;
  status: string;
  count: number;
  volcanoes: string[];
}

export interface RektekItem {
  domain: string;
  label: string;
  date: string | null;
  title: string;
  url: string | null;
}

export interface GroundMovementItem {
  id: string;
  title: string;
  reporter: string | null;
  occurred_at: string | null;
  lat: number | null;
  lng: number | null;
  province: string | null;
  regency: string | null;
  district: string | null;
  village: string | null;
  description: string | null;
  vulnerability: string | null;
  recommendation: string | null;
  share_url: string | null;
}

export interface PressReleaseItem {
  id: string;
  title: string;
  route: string | null;
  letter_number: string | null;
  date: string | null;
  author: string | null;
  volcano_name: string | null;
  detail_url: string | null;
}

export interface MagmaV2DashboardData {
  available: boolean;
  source: string;
  fetched_at: string;
  period_days: number;
  volcano_levels: VolcanoLevelAggregate[];
  statistics: {
    var: number;
    ven: number;
    vona: number;
  };
  rektek: RektekItem[];
  ground_movements: GroundMovementItem[];
  press_releases: PressReleaseItem[];
}
