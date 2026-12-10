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
    fetched_at: string;
    source: string;
  };
}
