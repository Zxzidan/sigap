import { distanceKm } from './geo';
import type { ActionCardData, HouseholdProfile, Volcano } from './types';

/**
 * Offline-capable fallback Risk Engine that mirrors the backend Laravel RiskActionEngine.
 * Ensures ActionCard always renders accurately even without network connectivity.
 */
export function generateOfflineActionCard(
  lat: number | null,
  lng: number | null,
  household: HouseholdProfile,
  volcanoes: Volcano[]
): ActionCardData {
  if (lat === null || lng === null || volcanoes.length === 0) {
    return {
      hazard: 'VOLCANO',
      subject_id: 'umum',
      subject_name: 'Lokasi belum diatur',
      level: 0,
      level_label: 'Panduan Umum',
      distance_km: null,
      danger_radius_km: null,
      in_danger_zone: false,
      is_critical: false,
      is_simulated: false,
      headline: 'Atur lokasi Anda untuk panduan bahaya yang tepat.',
      meaning:
        'Lokasi belum tersedia. Pilih kota/kecamatan Anda secara manual agar jarak bahaya dapat dihitung di perangkat.',
      actions: [
        'Pilih lokasi Anda di halaman Pengaturan atau tombol lokasi di atas.',
        'Lengkapi profil keluarga agar checklist tas siaga otomatis menyesuaikan.',
        'Simpan nomor darurat 112 dan pelajari arti 4 level gunung api.',
      ],
      prepare: [
        `Air minum minimal ${Math.max(1, household.members) * 6} liter & makanan tahan lama`,
        'Masker debu/abu vulkanik & dokumen penting dalam map kedap air',
      ],
      official_recommendations: [],
      nearest_evacuation_point: null,
      primary_cta: { label: 'Atur lokasi saya', href: '/pengaturan#lokasi' },
      source: {
        name: 'MAGMA Indonesia · PVMBG (Cache Lokal)',
        url: 'https://magma.esdm.go.id',
        updated_at: new Date().toISOString(),
      },
      generated_by: 'template',
      disclaimer: 'Mode offline menggunakan data terakhir di perangkat. Selalu ikuti arahan BPBD setempat.',
    };
  }

  const ranked = [...volcanoes]
    .map((v) => {
      const dist = distanceKm(lat, lng, v.lat, v.lng);
      const inZone = dist <= v.danger_radius_km;
      const score = v.level * 100 + (inZone ? 500 : 0) - Math.min(dist, 250);
      return { v, dist, inZone, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = ranked[0];
  const { v, dist, inZone } = top;

  const familyParts: string[] = [];
  if (household.elderly > 0) familyParts.push(`${household.elderly} lansia`);
  if (household.children > 0) familyParts.push(`${household.children} anak`);
  if (household.disability) familyParts.push('anggota disabilitas');
  const familyStr = familyParts.join(', ');

  const headlines: Record<number, string> = {
    1: 'Tidak ada peringatan aktif. Saatnya menyiapkan rencana.',
    2: inZone
      ? 'Anda dekat zona terlarang. Jauhi radius bahaya sekarang.'
      : 'Tetap waspada, hindari area terlarang.',
    3: inZone ? 'Bersiap evakuasi segera. Ikuti arahan BPBD.' : 'Bersiap untuk evakuasi.',
    4: inZone ? 'Evakuasi sekarang ke titik aman.' : 'Status Awas. Siap evakuasi & jauhi sektor bahaya.',
  };

  const zoneText = inZone
    ? `Lokasi Anda (${dist} km) berada di dalam radius bahaya ${v.danger_radius_km} km.`
    : `Lokasi Anda (${dist} km) berada di luar zona bahaya ${v.danger_radius_km} km yang direkomendasikan saat ini, tetapi bisa berubah bila status naik.`;

  return {
    hazard: 'VOLCANO',
    subject_id: v.slug,
    subject_name: v.name,
    level: v.level,
    level_label: v.level_label,
    distance_km: dist,
    danger_radius_km: v.danger_radius_km,
    in_danger_zone: inZone,
    is_critical: v.level >= 3 || inZone,
    is_simulated: v.is_simulated,
    headline: headlines[v.level] || headlines[2],
    meaning: `${v.name} berstatus ${v.level_label}. ${zoneText}`,
    actions: [
      familyStr
        ? `Siapkan tas siaga sekarang untuk keluarga (${familyStr}).`
        : 'Siapkan tas siaga, masker abu, dokumen penting, dan air minum.',
      'Sepakati titik kumpul dan hubungi kontak darurat keluarga.',
      'Pantau pengumuman resmi BPBD setempat saat sinyal kembali tersedia.',
    ],
    prepare: [
      `Air minum minimal ${Math.max(1, household.members) * 6} liter & makanan 3 hari`,
      'Masker penutup abu vulkanik & dokumen dalam map kedap air',
    ],
    official_recommendations: v.recommendations,
    nearest_evacuation_point: v.evacuation_points?.[0] ?? null,
    primary_cta:
      v.level >= 3 || inZone
        ? { label: 'Lihat rute evakuasi', href: `/peta?focus=${v.slug}` }
        : { label: 'Buka rencana & tas siaga', href: '/rencana' },
    source: {
      name: 'MAGMA Indonesia · PVMBG',
      url: v.source_url,
      updated_at: v.fetched_at || v.level_updated_at || new Date().toISOString(),
    },
    generated_by: 'template',
    disclaimer: 'Panduan pelengkap berbasis data resmi MAGMA PVMBG. Selalu ikuti arahan BPBD setempat.',
  };
}
