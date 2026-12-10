import type { SavedLocation } from './types';

export const PRESET_LOCATIONS: SavedLocation[] = [
  { id: 'candipuro', label: 'Candipuro, Lumajang (Dekat Semeru)', lat: -8.1794, lng: 113.0631, isPrimary: true },
  { id: 'merapi-magelang', label: 'Dukun, Magelang (KRB Merapi)', lat: -7.542, lng: 110.446 },
  { id: 'sleman', label: 'Cangkringan, Sleman (Dekat Merapi)', lat: -7.6378, lng: 110.4642 },
  { id: 'bandung-lembang', label: 'Lembang, Bandung Barat (WMS Jabar)', lat: -6.8115, lng: 107.6175 },
  { id: 'pelabuhanratu', label: 'Pelabuhanratu, Sukabumi (Pesisir & Tsunami)', lat: -6.9881, lng: 106.5514 },
  { id: 'lumajang', label: 'Lumajang Kota, Jawa Timur', lat: -8.1335, lng: 113.2248 },
  { id: 'malang', label: 'Malang, Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { id: 'probolinggo', label: 'Sukapura, Probolinggo (Dekat Bromo)', lat: -7.9162, lng: 112.9768 },
  { id: 'surabaya', label: 'Surabaya, Jawa Timur', lat: -7.2575, lng: 112.7521 },
  { id: 'denpasar', label: 'Denpasar, Bali', lat: -8.6705, lng: 115.2126 },
];

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatWibTime(isoString?: string | null): string {
  if (!isoString) return '--.-- WIB';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--.-- WIB';
  try {
    return (
      new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      })
        .format(date)
        .replace(':', '.') + ' WIB'
    );
  } catch {
    return date.toTimeString().slice(0, 5) + ' WIB';
  }
}

export function formatRelativeMinutes(isoString?: string | null): string {
  if (!isoString) return 'baru saja';
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(isoString).getTime()) / 60000));
  if (diffMin < 1) return 'baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

export function isDataStale(isoString?: string | null, thresholdMinutes = 30): boolean {
  if (!isoString) return false;
  const diffMin = (Date.now() - new Date(isoString).getTime()) / 60000;
  return diffMin > thresholdMinutes;
}
