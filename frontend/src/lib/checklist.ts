import type { HouseholdProfile } from './types';

export interface ChecklistItemDef {
  key: string;
  category: 'Dokumen' | 'Obat & Kesehatan' | 'Makanan & Air' | 'Lansia, Anak & Khusus' | 'Perlengkapan';
  label: string;
  quantity: string;
  priority: 'wajib' | 'personal';
}

export function buildChecklistForHousehold(household: HouseholdProfile): ChecklistItemDef[] {
  const members = Math.max(1, household.members);
  const waterLiters = members * 6;

  const items: ChecklistItemDef[] = [
    // Dokumen
    {
      key: 'doc-ktp-kk',
      category: 'Dokumen',
      label: 'KTP, Kartu Keluarga, Akta & buku tabungan dalam map kedap air',
      quantity: '1 paket',
      priority: 'wajib',
    },
    {
      key: 'doc-cash',
      category: 'Dokumen',
      label: 'Uang tunai pecahan kecil (saat ATM/sinyal mati)',
      quantity: 'Cukup 3 hari',
      priority: 'wajib',
    },
    {
      key: 'doc-contacts',
      category: 'Dokumen',
      label: 'Catatan nomor darurat & kontak keluarga di kertas',
      quantity: '1 lembar',
      priority: 'wajib',
    },

    // Obat & Kesehatan
    {
      key: 'med-mask',
      category: 'Obat & Kesehatan',
      label: 'Masker debu/abu vulkanik (N95 atau medis) + kacamata pelindung',
      quantity: `${members * 3} buah`,
      priority: 'wajib',
    },
    {
      key: 'med-p3k',
      category: 'Obat & Kesehatan',
      label: 'Kotak P3K dasar (plester, antiseptik, obat demam & diare)',
      quantity: '1 kotak',
      priority: 'wajib',
    },

    // Makanan & Air
    {
      key: 'food-water',
      category: 'Makanan & Air',
      label: 'Air minum bersih siap minum (minimal 2L/orang/hari × 3 hari)',
      quantity: `${waterLiters} liter`,
      priority: 'wajib',
    },
    {
      key: 'food-dry',
      category: 'Makanan & Air',
      label: 'Makanan siap santap tahan lama (biskuit, abon, makanan kaleng)',
      quantity: `${members * 3} porsi harian`,
      priority: 'wajib',
    },

    // Perlengkapan
    {
      key: 'gear-light',
      category: 'Perlengkapan',
      label: 'Senter LED, baterai cadangan, dan peluit darurat',
      quantity: '1 set',
      priority: 'wajib',
    },
    {
      key: 'gear-powerbank',
      category: 'Perlengkapan',
      label: 'Powerbank terisi penuh + kabel pengisi daya ponsel',
      quantity: '1–2 unit',
      priority: 'wajib',
    },
    {
      key: 'gear-clothes',
      category: 'Perlengkapan',
      label: 'Pakaian lengan panjang, jaket, jas hujan & alas kaki kuat',
      quantity: `${members} set`,
      priority: 'wajib',
    },
  ];

  // Dynamic personal items based on household profile
  if (household.elderly > 0) {
    items.push({
      key: 'special-elderly-meds',
      category: 'Lansia, Anak & Khusus',
      label: 'Obat rutin lansia (hipertensi/diabetes/jantung) + resep dokter',
      quantity: `7 hari (${household.elderly} lansia)`,
      priority: 'personal',
    });
    items.push({
      key: 'special-elderly-aid',
      category: 'Lansia, Anak & Khusus',
      label: 'Kacamata cadangan, alat bantu jalan/dengar & selimut hangat lansia',
      quantity: `${household.elderly} set`,
      priority: 'personal',
    });
  }

  if (household.children > 0) {
    items.push({
      key: 'special-child-food',
      category: 'Lansia, Anak & Khusus',
      label: 'Susu, makanan anak/bayi, popok & tisu basah',
      quantity: `3 hari (${household.children} anak)`,
      priority: 'personal',
    });
    items.push({
      key: 'special-child-id',
      category: 'Lansia, Anak & Khusus',
      label: 'Kartu identitas anak (nama + kontak orang tua di saku/gelang)',
      quantity: `${household.children} kartu`,
      priority: 'personal',
    });
  }

  if (household.disability) {
    items.push({
      key: 'special-disability',
      category: 'Lansia, Anak & Khusus',
      label: 'Alat bantu disabilitas, baterai alat medis & kartu kebutuhan khusus',
      quantity: '1 paket',
      priority: 'personal',
    });
  }

  if (household.pets) {
    items.push({
      key: 'special-pets',
      category: 'Lansia, Anak & Khusus',
      label: 'Kandang/tali hewan peliharaan + pakan kering 3 hari',
      quantity: '1 set',
      priority: 'personal',
    });
  }

  if (household.vehicle === 'motor') {
    items.push({
      key: 'gear-motor',
      category: 'Perlengkapan',
      label: 'Helm bervisor, kacamata anti-abu & kunci cadangan motor (BBM penuh)',
      quantity: '1 set',
      priority: 'personal',
    });
  } else if (household.vehicle === 'car') {
    items.push({
      key: 'gear-car',
      category: 'Perlengkapan',
      label: 'Kunci cadangan mobil, kabel jumper & tangki BBM minimal 3/4 penuh',
      quantity: '1 set',
      priority: 'personal',
    });
  }

  return items;
}
