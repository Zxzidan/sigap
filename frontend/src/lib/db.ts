import Dexie, { type Table } from 'dexie';
import { PRESET_LOCATIONS } from './geo';
import type {
  ActionCardData,
  Earthquake,
  EvacuationPlan,
  EvacuationPoint,
  UserProfile,
  Volcano,
} from './types';

export interface ChecklistRecord {
  key: string;
  checked: boolean;
  updatedAt: string;
}

export interface CacheMetaRecord {
  id: 'snapshot';
  lastUpdatedAt: string;
  actionCard: ActionCardData | null;
  isSimulationActive: boolean;
}

export const DEFAULT_PROFILE: UserProfile = {
  id: 'default',
  onboarded: true,
  locations: [{ ...PRESET_LOCATIONS[0], isPrimary: true }],
  household: {
    members: 3,
    elderly: 1,
    children: 1,
    disability: false,
    pets: false,
    vehicle: 'motor',
  },
  emergencyContacts: [
    { name: 'BPBD Kab. Lumajang', phone: '0334-882749', relation: 'BPBD' },
  ],
  notif: {
    enabled: false,
    hazards: ['VOLCANO', 'EARTHQUAKE'],
    volcanoIds: ['semeru', 'bromo'],
    minMagnitude: 4.5,
    quietHours: ['22:00', '06:00'],
  },
  accessibility: {
    largeText: false,
    highContrast: false,
    darkMode: false,
    language: 'id',
  },
};

export const DEFAULT_EVAC_PLAN: EvacuationPlan = {
  id: 'default',
  meetingPoint: 'Lapangan Desa Penanggal (Posko Utama Candipuro)',
  routeNotes: 'Lewat Jl. Raya Penanggal menjauh dari aliran Besuk Kobokan; hindari jembatan rendah saat hujan.',
  savedShelterId: 1,
  savedShelterName: 'Lapangan Desa Penanggal (Posko Utama Candipuro)',
  savedShelterAddress: 'Jl. Raya Penanggal, Kec. Candipuro, Kab. Lumajang, Jawa Timur',
  updatedAt: new Date().toISOString(),
};

class TangguhBumiDatabase extends Dexie {
  profiles!: Table<UserProfile, string>;
  volcanoes!: Table<Volcano, string>;
  earthquakes!: Table<Earthquake, string>;
  evacuationPoints!: Table<EvacuationPoint, number>;
  checklist!: Table<ChecklistRecord, string>;
  evacPlans!: Table<EvacuationPlan, string>;
  meta!: Table<CacheMetaRecord, string>;

  constructor() {
    super('TangguhBumiDB');
    this.version(1).stores({
      profiles: 'id',
      volcanoes: 'slug, level',
      earthquakes: 'id, time',
      evacuationPoints: 'id, volcano_id',
      checklist: 'key',
      evacPlans: 'id',
      meta: 'id',
    });
  }
}

export const db = new TangguhBumiDatabase();

export async function getUserProfile(): Promise<UserProfile> {
  const existing = await db.profiles.get('default');
  if (existing) return existing;
  return { ...DEFAULT_PROFILE };
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await db.profiles.put({ ...profile, id: 'default' });
}

export async function getEvacuationPlan(): Promise<EvacuationPlan> {
  const existing = await db.evacPlans.get('default');
  if (existing) return existing;
  return { ...DEFAULT_EVAC_PLAN };
}

export async function saveEvacuationPlan(plan: EvacuationPlan): Promise<void> {
  await db.evacPlans.put({ ...plan, id: 'default', updatedAt: new Date().toISOString() });
}

export async function clearAllLocalData(): Promise<void> {
  await Promise.all([
    db.profiles.clear(),
    db.volcanoes.clear(),
    db.earthquakes.clear(),
    db.evacuationPoints.clear(),
    db.checklist.clear(),
    db.evacPlans.clear(),
    db.meta.clear(),
  ]);
}
