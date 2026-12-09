<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\HazardType;
use App\Enums\VolcanoLevel;
use App\Models\Earthquake;
use App\Models\EvacuationPoint;
use App\Models\Volcano;
use Illuminate\Support\Collection;

class RiskActionEngine
{
    public function __construct(
        public GeoService $geoService,
    ) {}

    /**
     * Generate a validated, rule-based personal ActionCard (never free-form AI safety advice).
     * Never writes "Anda aman"; always uses "di luar zona yang direkomendasikan saat ini".
     *
     * @param  array{members?: int, elderly?: int, children?: int, disability?: bool, pets?: bool, vehicle?: string}  $household
     * @return array<string, mixed>
     */
    public function generate(?float $lat, ?float $lng, array $household = []): array
    {
        $normalizedHousehold = [
            'members' => max(1, (int) ($household['members'] ?? 1)),
            'elderly' => max(0, (int) ($household['elderly'] ?? 0)),
            'children' => max(0, (int) ($household['children'] ?? 0)),
            'disability' => (bool) ($household['disability'] ?? false),
            'pets' => (bool) ($household['pets'] ?? false),
            'vehicle' => in_array($household['vehicle'] ?? 'none', ['none', 'motor', 'car'], true)
                ? (string) ($household['vehicle'] ?? 'none')
                : 'none',
        ];

        $volcanoes = Volcano::with('evacuationPoints')->get();
        $earthquakes = Earthquake::where('occurred_at', '>=', now()->subHours(24))
            ->orderByDesc('occurred_at')
            ->limit(15)
            ->get();

        if ($lat === null || $lng === null) {
            return $this->buildGeneralFallbackCard($volcanoes, $normalizedHousehold);
        }

        $rankedVolcanoes = $volcanoes->map(function (Volcano $volcano) use ($lat, $lng): array {
            $distance = $this->geoService->distanceKm($lat, $lng, $volcano->lat, $volcano->lng);
            $inDangerZone = $distance <= $volcano->danger_radius_km;
            $urgencyScore = ($volcano->level->value * 100)
                + ($inDangerZone ? 500 : 0)
                - min($distance, 250);

            return [
                'volcano' => $volcano,
                'distance_km' => $distance,
                'in_danger_zone' => $inDangerZone,
                'urgency_score' => $urgencyScore,
            ];
        })->sortByDesc('urgency_score')->values();

        $topEarthquake = $earthquakes->map(function (Earthquake $quake) use ($lat, $lng): array {
            $distance = $this->geoService->distanceKm($lat, $lng, $quake->lat, $quake->lng);
            $isRecent = $quake->occurred_at->greaterThanOrEqualTo(now()->subHours(2));
            $urgencyScore = ($quake->magnitude * 65)
                + ($quake->tsunami_potential ? 600 : 0)
                + ($isRecent ? 120 : 0)
                - min($distance, 250);

            return [
                'earthquake' => $quake,
                'distance_km' => $distance,
                'urgency_score' => $urgencyScore,
            ];
        })->filter(fn (array $item): bool => $item['distance_km'] <= 150 && $item['earthquake']->magnitude >= 4.0)
            ->sortByDesc('urgency_score')
            ->first();

        $topVolcano = $rankedVolcanoes->first();

        if (
            $topEarthquake !== null
            && (
                $topEarthquake['earthquake']->tsunami_potential
                || ($topEarthquake['earthquake']->magnitude >= 5.0 && $topEarthquake['distance_km'] <= 60)
                || ($topVolcano === null || $topVolcano['volcano']->level === VolcanoLevel::Normal)
            )
            && ($topVolcano === null || ! $topVolcano['in_danger_zone'] || $topVolcano['volcano']->level->value < 3)
        ) {
            return $this->buildEarthquakeCard($topEarthquake['earthquake'], $topEarthquake['distance_km'], $normalizedHousehold);
        }

        if ($topVolcano !== null && ($topVolcano['distance_km'] <= 120 || $topVolcano['volcano']->level->value >= 3)) {
            return $this->buildVolcanoCard(
                $topVolcano['volcano'],
                $topVolcano['distance_km'],
                $topVolcano['in_danger_zone'],
                $normalizedHousehold,
                $lat,
                $lng,
            );
        }

        return $this->buildNoActiveHazardCard($volcanoes->first(), $normalizedHousehold);
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @return array<string, mixed>
     */
    private function buildVolcanoCard(
        Volcano $volcano,
        float $distanceKm,
        bool $inDangerZone,
        array $household,
        float $lat,
        float $lng,
    ): array {
        $level = $volcano->level;
        $familyNote = $this->formatFamilySummary($household);
        $nearestShelter = $this->findNearestShelter($volcano->evacuationPoints, $lat, $lng);

        $headline = match ($level) {
            VolcanoLevel::Normal => 'Tidak ada peringatan aktif. Saatnya menyiapkan rencana.',
            VolcanoLevel::Waspada => $inDangerZone
                ? 'Anda dekat zona terlarang. Jauhi radius bahaya sekarang.'
                : 'Tetap waspada, hindari area terlarang.',
            VolcanoLevel::Siaga => $inDangerZone
                ? 'Bersiap evakuasi segera. Ikuti arahan BPBD setempat.'
                : 'Bersiap untuk evakuasi.',
            VolcanoLevel::Awas => $inDangerZone
                ? 'Evakuasi sekarang ke titik aman.'
                : 'Status Awas. Siap evakuasi dan hindari sektor bahaya.',
        };

        $zoneClause = $inDangerZone
            ? "Lokasi Anda ({$distanceKm} km) berada di dalam radius bahaya {$volcano->danger_radius_km} km yang direkomendasikan PVMBG."
            : "Lokasi Anda ({$distanceKm} km) berada di luar zona bahaya {$volcano->danger_radius_km} km yang direkomendasikan saat ini, tetapi bisa berubah bila status naik.";

        $meaning = match ($level) {
            VolcanoLevel::Normal => "{$volcano->name} berstatus Normal ({$volcano->level->romanNumeral()}). {$zoneClause}",
            VolcanoLevel::Waspada => "Aktivitas {$volcano->name} meningkat di atas normal. {$zoneClause}",
            VolcanoLevel::Siaga => "Aktivitas {$volcano->name} meningkat intensif menuju potensi erupsi berbahaya. {$zoneClause}",
            VolcanoLevel::Awas => "Erupsi besar sedang berlangsung atau berpotensi segera terjadi di {$volcano->name}. {$zoneClause}",
        };

        $actions = $this->buildVolcanoActions($level, $inDangerZone, $household, $familyNote, $nearestShelter);
        $prepare = $this->buildPrepareItems($household, $level->value >= 3);

        return [
            'hazard' => HazardType::Volcano->value,
            'subject_id' => $volcano->slug,
            'subject_name' => $volcano->name,
            'level' => $level->value,
            'level_label' => $level->label(),
            'distance_km' => $distanceKm,
            'danger_radius_km' => $volcano->danger_radius_km,
            'in_danger_zone' => $inDangerZone,
            'is_critical' => $level->value >= 3 || $inDangerZone,
            'is_simulated' => $volcano->is_simulated,
            'headline' => $headline,
            'meaning' => $meaning,
            'actions' => array_slice($actions, 0, 3),
            'prepare' => $prepare,
            'official_recommendations' => $volcano->recommendations ?? [],
            'nearest_evacuation_point' => $nearestShelter,
            'primary_cta' => $level->value >= 3 || $inDangerZone
                ? ['label' => 'Lihat rute evakuasi', 'href' => '/peta?focus='.$volcano->slug]
                : ['label' => 'Siapkan rencana & tas siaga', 'href' => '/rencana'],
            'source' => [
                'name' => 'MAGMA Indonesia · PVMBG',
                'url' => $volcano->source_url,
                'updated_at' => ($volcano->fetched_at ?? $volcano->level_updated_at ?? now())->toIso8601String(),
            ],
            'generated_by' => 'template',
            'disclaimer' => 'Panduan pelengkap berbasis data resmi MAGMA PVMBG. Selalu ikuti arahan BPBD dan otoritas setempat.',
        ];
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @param  array<string, mixed>|null  $nearestShelter
     * @return list<string>
     */
    private function buildVolcanoActions(
        VolcanoLevel $level,
        bool $inDangerZone,
        array $household,
        string $familyNote,
        ?array $nearestShelter,
    ): array {
        $shelterHint = $nearestShelter !== null
            ? " menuju {$nearestShelter['name']} ({$nearestShelter['distance_km']} km)"
            : ' ke posko BPBD terdekat';

        $transportAction = match ($household['vehicle']) {
            'car' => 'Pastikan bahan bakar mobil cukup dan parkir menghadap arah keluar.',
            'motor' => 'Siapkan helm, masker abu, kacamata pelindung, dan BBM motor penuh.',
            default => 'Koordinasi tumpangan tetangga atau titik jemput BPBD lebih awal.',
        };

        if ($level === VolcanoLevel::Awas) {
            return [
                $inDangerZone
                    ? "Segera tinggalkan zona bahaya{$shelterHint} mengikuti jalur resmi BPBD."
                    : "Tetap di luar zona bahaya dan siap bergerak{$shelterHint} bila BPBD memberi instruksi.",
                $household['elderly'] > 0 || $household['disability'] || $household['children'] > 0
                    ? "Prioritaskan pendampingan {$familyNote} dengan masker dan obat rutin."
                    : 'Kenakan masker penutup hidung-mulut, pakaian lengan panjang, dan bawa tas siaga.',
                $transportAction,
            ];
        }

        if ($level === VolcanoLevel::Siaga) {
            return [
                $familyNote !== ''
                    ? "Siapkan tas siaga sekarang untuk keluarga ({$familyNote}) termasuk obat dan masker."
                    : 'Siapkan tas siaga, masker N95/kain, dokumen penting, dan air minum 3 hari.',
                "Sepakati titik kumpul keluarga{$shelterHint} dan hubungi kontak darurat.",
                $household['vehicle'] === 'none'
                    ? 'Pastikan akses transportasi evakuasi dengan RT/RW atau BPBD setempat.'
                    : 'Pantau pengumuman resmi BPBD/MAGMA setiap saat dan siagakan kendaraan.',
            ];
        }

        if ($level === VolcanoLevel::Waspada) {
            return [
                'Hindari radius terlarang dan aliran sungai berhulu puncak saat hujan.',
                $familyNote !== ''
                    ? "Periksa kelengkapan tas siaga khusus {$familyNote}."
                    : 'Periksa stok masker, senter, dan dokumen penting di satu tas.',
                'Aktifkan notifikasi kenaikan level agar mendapat kabar cepat bila status naik.',
            ];
        }

        return [
            'Susun rencana evakuasi keluarga dan tentukan titik kumpul bersama.',
            'Lengkapi checklist tas siaga dasar minimal untuk kebutuhan 72 jam.',
            'Simpan nomor darurat 112 dan BPBD kabupaten di ponsel semua anggota keluarga.',
        ];
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @return array<string, mixed>
     */
    private function buildEarthquakeCard(Earthquake $quake, float $distanceKm, array $household): array
    {
        $tsunamiClause = $quake->tsunami_potential
            ? 'PERHATIAN: Terdapat potensi tsunami menurut pemantauan awal. Jika Anda di pesisir, segera jauhi pantai menuju tempat tinggi.'
            : 'Tidak ada indikasi tsunami pada data awal, namun tetap waspada gempa susulan dan pantau sumber resmi.';

        $actions = $quake->tsunami_potential
            ? [
                'Jika berada di area pantai, segera bergerak ke dataran tinggi tanpa menunggu sirine.',
                'Lindungi kepala dengan tas atau bantal; jauhi kaca, lemari tinggi, dan tiang listrik.',
                'Periksa kondisi keluarga, matikan gas/listrik bila aman, lalu pantau info resmi.',
            ]
            : [
                'Jika guncangan terasa: Merunduk, Berlindung di bawah meja kokoh, dan Bertahan.',
                'Setelah guncangan berhenti, keluar menuju ruang terbuka menjauhi bangunan retak.',
                'Waspada gempa susulan dan cek pembaruan resmi BMKG/MAGMA sebelum masuk kembali.',
            ];

        return [
            'hazard' => HazardType::Earthquake->value,
            'subject_id' => (string) $quake->id,
            'subject_name' => "Gempa M{$quake->magnitude}",
            'level' => $quake->tsunami_potential || $quake->magnitude >= 5.5 ? 4 : ($quake->magnitude >= 4.8 ? 3 : 2),
            'level_label' => $quake->tsunami_potential ? 'Awas Tsunami' : ($quake->magnitude >= 5.0 ? 'Waspada Kuat' : 'Tercatat'),
            'distance_km' => $distanceKm,
            'danger_radius_km' => null,
            'in_danger_zone' => $distanceKm <= 50 && $quake->magnitude >= 5.0,
            'is_critical' => $quake->tsunami_potential || $quake->magnitude >= 5.5,
            'is_simulated' => false,
            'headline' => $quake->tsunami_potential
                ? 'Gempa berpotensi tsunami. Jauhi pantai sekarang.'
                : "Gempa M{$quake->magnitude} tercatat {$distanceKm} km dari Anda.",
            'meaning' => "Pusat gempa di {$quake->region} (kedalaman {$quake->depth_km} km). {$tsunamiClause}",
            'actions' => $actions,
            'prepare' => $this->buildPrepareItems($household, $quake->magnitude >= 5.0),
            'official_recommendations' => [
                $tsunamiClause,
                'Gunakan tangga darurat, jangan gunakan lift saat atau sesudah gempa.',
            ],
            'nearest_evacuation_point' => null,
            'primary_cta' => ['label' => 'Lihat detail gempa & peta', 'href' => '/gempa/'.$quake->id],
            'source' => [
                'name' => 'MAGMA Indonesia · PVMBG / BMKG',
                'url' => $quake->source_url,
                'updated_at' => ($quake->fetched_at ?? $quake->occurred_at)->toIso8601String(),
            ],
            'generated_by' => 'template',
            'disclaimer' => 'Rujukan utama gempa dan peringatan tsunami tetap BMKG & MAGMA PVMBG.',
        ];
    }

    /**
     * @param  Collection<int, Volcano>  $volcanoes
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @return array<string, mixed>
     */
    private function buildGeneralFallbackCard(Collection $volcanoes, array $household): array
    {
        $latest = $volcanoes->sortByDesc('fetched_at')->first();

        return [
            'hazard' => HazardType::Volcano->value,
            'subject_id' => 'umum',
            'subject_name' => 'Lokasi belum diatur',
            'level' => 0,
            'level_label' => 'Panduan Umum',
            'distance_km' => null,
            'danger_radius_km' => null,
            'in_danger_zone' => false,
            'is_critical' => false,
            'is_simulated' => false,
            'headline' => 'Atur lokasi Anda untuk panduan bahaya yang tepat.',
            'meaning' => 'Lokasi belum tersedia, jadi kami belum dapat menghitung jarak ke gunung api atau gempa terdekat. Pilih lokasi manual atau aktifkan GPS.',
            'actions' => [
                'Pilih kota atau kecamatan Anda secara manual di bagian lokasi.',
                'Lengkapi profil keluarga agar daftar tas siaga menyesuaikan kebutuhan Anda.',
                'Pelajari arti 4 level gunung api dan simpan nomor darurat 112.',
            ],
            'prepare' => $this->buildPrepareItems($household, false),
            'official_recommendations' => [],
            'nearest_evacuation_point' => null,
            'primary_cta' => ['label' => 'Atur lokasi saya', 'href' => '/pengaturan#lokasi'],
            'source' => [
                'name' => 'MAGMA Indonesia · PVMBG',
                'url' => 'https://magma.esdm.go.id',
                'updated_at' => ($latest?->fetched_at ?? now())->toIso8601String(),
            ],
            'generated_by' => 'template',
            'disclaimer' => 'Lokasi presisi hanya disimpan di perangkat Anda.',
        ];
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @return array<string, mixed>
     */
    private function buildNoActiveHazardCard(?Volcano $referenceVolcano, array $household): array
    {
        return [
            'hazard' => HazardType::Volcano->value,
            'subject_id' => 'normal',
            'subject_name' => 'Sekitar Lokasi Anda',
            'level' => 1,
            'level_label' => 'Normal',
            'distance_km' => null,
            'danger_radius_km' => null,
            'in_danger_zone' => false,
            'is_critical' => false,
            'is_simulated' => false,
            'headline' => 'Tidak ada peringatan aktif di sekitar Anda. Saatnya menyiapkan rencana.',
            'meaning' => 'Lokasi Anda berada di luar zona bahaya gunung api aktif yang direkomendasikan saat ini. Gunakan waktu tenang untuk melengkapi rencana keluarga.',
            'actions' => [
                'Lengkapi checklist tas siaga keluarga untuk 72 jam.',
                'Tentukan titik kumpul keluarga dan simpan kontak darurat BPBD.',
                'Aktifkan notifikasi untuk wilayah keluarga atau gunung yang ingin dipantau.',
            ],
            'prepare' => $this->buildPrepareItems($household, false),
            'official_recommendations' => [],
            'nearest_evacuation_point' => null,
            'primary_cta' => ['label' => 'Buka Rencana Siaga', 'href' => '/rencana'],
            'source' => [
                'name' => 'MAGMA Indonesia · PVMBG',
                'url' => 'https://magma.esdm.go.id',
                'updated_at' => ($referenceVolcano?->fetched_at ?? now())->toIso8601String(),
            ],
            'generated_by' => 'template',
            'disclaimer' => 'Kondisi alam dapat berubah sewaktu-waktu. Selalu pantau informasi resmi MAGMA PVMBG dan BPBD.',
        ];
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     * @return list<string>
     */
    private function buildPrepareItems(array $household, bool $urgent): array
    {
        $waterLiters = $household['members'] * 6;
        $items = [
            "Air minum minimal {$waterLiters} liter & makanan tahan lama untuk {$household['members']} orang (3 hari)",
            'Masker penutup debu/abu vulkanik (N95/medis) & kacamata pelindung',
            'Dokumen penting (KTP, KK, buku tabungan) dalam map kedap air + uang tunai',
            'Senter, baterai cadangan, powerbank penuh, dan peluit',
        ];

        if ($household['elderly'] > 0) {
            $items[] = "Obat rutin lansia untuk 7 hari, alat bantu jalan/kacamata ({$household['elderly']} lansia)";
        }
        if ($household['children'] > 0) {
            $items[] = "Susu/makanan anak, popok, baju hangat, dan kartu identitas anak ({$household['children']} anak)";
        }
        if ($household['disability']) {
            $items[] = 'Alat bantu disabilitas, obat khusus, dan catatan kebutuhan medis darurat';
        }
        if ($household['pets']) {
            $items[] = 'Kandang/tali hewan peliharaan dan pakan darurat 3 hari';
        }
        if ($urgent) {
            array_unshift($items, 'Letakkan tas siaga di dekat pintu keluar agar bisa langsung dibawa');
        }

        return $items;
    }

    /**
     * @param  array{members: int, elderly: int, children: int, disability: bool, pets: bool, vehicle: string}  $household
     */
    private function formatFamilySummary(array $household): string
    {
        $parts = [];
        if ($household['elderly'] > 0) {
            $parts[] = "{$household['elderly']} lansia";
        }
        if ($household['children'] > 0) {
            $parts[] = "{$household['children']} anak";
        }
        if ($household['disability']) {
            $parts[] = 'anggota disabilitas';
        }
        if ($household['pets']) {
            $parts[] = 'hewan peliharaan';
        }

        return implode(', ', $parts);
    }

    /**
     * @param  Collection<int, EvacuationPoint>  $points
     * @return array<string, mixed>|null
     */
    private function findNearestShelter(Collection $points, float $lat, float $lng): ?array
    {
        if ($points->isEmpty()) {
            return null;
        }

        $ranked = $points->map(function ($point) use ($lat, $lng): array {
            return [
                'id' => $point->id,
                'name' => $point->name,
                'district' => $point->district,
                'address' => $point->address,
                'lat' => $point->lat,
                'lng' => $point->lng,
                'capacity' => $point->capacity,
                'facilities' => $point->facilities ?? [],
                'contact_phone' => $point->contact_phone,
                'distance_km' => $this->geoService->distanceKm($lat, $lng, $point->lat, $point->lng),
            ];
        })->sortBy('distance_km')->first();

        return $ranked;
    }
}
