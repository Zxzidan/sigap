<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\VolcanoLevel;
use App\Models\Volcano;
use Illuminate\Database\Seeder;

class VolcanoSeeder extends Seeder
{
    public function run(): void
    {
        $volcanoes = [
            [
                'slug' => 'semeru',
                'name' => 'Gunung Semeru',
                'province' => 'Jawa Timur',
                'elevation_m' => 3676,
                'lat' => -8.1077000,
                'lng' => 112.9224000,
                'level' => VolcanoLevel::Waspada,
                'danger_radius_km' => 8.0,
                'vona_code' => 'ORANGE',
                'level_updated_at' => now()->subHours(2),
                'report_text' => 'Gunung api terlihat jelas hingga tertutup kabut 0-II. Teramati asap kawah utama berwarna putih dengan intensitas sedang tinggi sekitar 300-500 meter dari puncak. Terekam 18 kali gempa Letusan/Erupsi dengan amplitudo 12-22 mm dan lama gempa 65-115 detik, serta 4 kali gempa Guguran amplitudo 4-8 mm. VONA diterbitkan dengan kode warna ORANGE, kolom abu teramati ±600 m di atas puncak condong ke arah barat daya.',
                'recommendations' => [
                    'Tidak melakukan aktivitas apapun di sektor tenggara di sepanjang Besuk Kobokan, sejauh 8 km dari puncak (pusat erupsi).',
                    'Di luar jarak tersebut, masyarakat tidak melakukan aktivitas pada jarak 500 meter dari tepi sungai (sempadan sungai) di sepanjang Besuk Kobokan karena berpotensi terlanda perluasan awan panas dan aliran lahar hingga jarak 13 km dari puncak.',
                    'Tidak beraktivitas dalam radius 3 km dari kawah/puncak Gunung Api Semeru karena rawan terhadap bahaya lontaran batu (pijar).',
                    'Mewaspadai potensi awan panas guguran (APG), guguran lava, dan lahar di sepanjang aliran sungai/lembah yang berhulu di puncak Gunung Api Semeru, terutama sepanjang Besuk Kobokan, Besuk Bang, Besuk Kembar, dan Besuk Sat.',
                ],
                'status_history' => [
                    ['level' => 2, 'label' => 'Waspada', 'date' => '2026-11-18', 'note' => 'Aktivitas erupsi eksplosif skala sedang terpantau stabil (PVMBG)'],
                    ['level' => 3, 'label' => 'Siaga', 'date' => '2026-07-04', 'note' => 'Peningkatan guguran awan panas ke arah Besuk Kobokan'],
                    ['level' => 2, 'label' => 'Waspada', 'date' => '2026-03-12', 'note' => 'Penurunan intensitas kegempaan vulkanik dalam'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/semeru',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
            [
                'slug' => 'bromo',
                'name' => 'Gunung Bromo',
                'province' => 'Jawa Timur',
                'elevation_m' => 2329,
                'lat' => -7.9425000,
                'lng' => 112.9530000,
                'level' => VolcanoLevel::Waspada,
                'danger_radius_km' => 1.5,
                'vona_code' => 'YELLOW',
                'level_updated_at' => now()->subHours(5),
                'report_text' => 'Asap kawah teramati berwarna putih tipis hingga sedang dengan tinggi 50-150 meter di atas puncak kawah. Kegempaan didominasi tremor menerus amplitudo 0.5-1 mm (dominan 0.5 mm). Bau gas belerang tercium lemah di sekitar bibir kawah.',
                'recommendations' => [
                    'Masyarakat dan wisatawan tidak memasuki kawasan dalam radius 1 km dari kawah aktif Gunung Bromo.',
                    'Waspadai terjadinya erupsi freatik secara tiba-tiba tanpa didahului gejala vulkanik yang jelas.',
                ],
                'status_history' => [
                    ['level' => 2, 'label' => 'Waspada', 'date' => '2026-10-02', 'note' => 'Aktivitas hembusan kawah dan tremor menerus stabil'],
                    ['level' => 1, 'label' => 'Normal', 'date' => '2026-05-14', 'note' => 'Kegempaan rendah'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/bromo',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
            [
                'slug' => 'merapi',
                'name' => 'Gunung Merapi',
                'province' => 'DI Yogyakarta & Jawa Tengah',
                'elevation_m' => 2968,
                'lat' => -7.5407000,
                'lng' => 110.4457000,
                'level' => VolcanoLevel::Siaga,
                'danger_radius_km' => 7.0,
                'vona_code' => 'ORANGE',
                'level_updated_at' => now()->subHours(1),
                'report_text' => 'Teramati 11 kali guguran lava ke arah barat daya (Kali Bebeng) dengan jarak luncur maksimum 1.600 meter. Kubah lava barat daya dan tengah masih aktif mengalami pertumbuhan lambat. Suplai magma masih berlangsung yang dapat memicu awan panas guguran di dalam daerah potensi bahaya.',
                'recommendations' => [
                    'Potensi bahaya saat ini berupa guguran lava dan awan panas pada sektor selatan-barat daya meliputi Sungai Boyong maksimal 5 km, Sungai Bedog, Krasak, Bebeng maksimal 7 km.',
                    'Masyarakat agar tidak melakukan kegiatan apapun di daerah potensi bahaya.',
                    'Masyarakat agar mewaspadai bahaya lahar dan awan panas guguran terutama saat terjadi hujan di seputar Gunung Merapi.',
                ],
                'status_history' => [
                    ['level' => 3, 'label' => 'Siaga', 'date' => '2026-01-05', 'note' => 'Aktivitas kubah lava dan guguran lava intensif (BPPTKG/PVMBG)'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/merapi',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
            [
                'slug' => 'ijen',
                'name' => 'Gunung Ijen',
                'province' => 'Jawa Timur',
                'elevation_m' => 2386,
                'lat' => -8.0580000,
                'lng' => 114.2420000,
                'level' => VolcanoLevel::Normal,
                'danger_radius_km' => 1.5,
                'vona_code' => 'GREEN',
                'level_updated_at' => now()->subHours(6),
                'report_text' => 'Visual danau kawah teramati tenang, warna air hijau toska dengan hembusan asap solfatara tipis setinggi 50 meter. Kegempaan vulkanik dangkal dalam batas normal.',
                'recommendations' => [
                    'Masyarakat dan penambang belerang tetap menggunakan masker pelindung gas saat berada di dekat kawah.',
                    'Tidak mendekati bibir kawah apabila tercium bau gas belerang menyengat.',
                ],
                'status_history' => [
                    ['level' => 1, 'label' => 'Normal', 'date' => '2026-08-21', 'note' => 'Penurunan aktivitas gas dan kegempaan'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/ijen',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
            [
                'slug' => 'kelud',
                'name' => 'Gunung Kelud',
                'province' => 'Jawa Timur',
                'elevation_m' => 1731,
                'lat' => -7.9300000,
                'lng' => 112.3080000,
                'level' => VolcanoLevel::Normal,
                'danger_radius_km' => 1.0,
                'vona_code' => 'GREEN',
                'level_updated_at' => now()->subHours(8),
                'report_text' => 'Cuaca cerah hingga berawan, suhu air danau kawah stabil pada kisaran normal. Tidak terekam kegempaan vulkanik signifikan.',
                'recommendations' => [
                    'Wisatawan tetap mengikuti jalur resmi yang ditetapkan pengelola dan BPBD setempat.',
                ],
                'status_history' => [
                    ['level' => 1, 'label' => 'Normal', 'date' => '2026-01-01', 'note' => 'Kondisi vulkanik stabil'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/kelud',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
            [
                'slug' => 'lewotobi-laki-laki',
                'name' => 'Gunung Lewotobi Laki-Laki',
                'province' => 'Nusa Tenggara Timur',
                'elevation_m' => 1584,
                'lat' => -8.5389000,
                'lng' => 122.7682000,
                'level' => VolcanoLevel::Awas,
                'danger_radius_km' => 7.0,
                'vona_code' => 'RED',
                'level_updated_at' => now()->subMinutes(40),
                'report_text' => 'Terjadi erupsi menerus disertai kolom abu kelabu tebal setinggi 1.500 meter di atas puncak condong ke barat laut. Terdengar suara gemuruh sedang hingga kuat dari pos pengamatan. VONA RED diterbitkan untuk keselamatan penerbangan.',
                'recommendations' => [
                    'Masyarakat di sekitar G. Lewotobi Laki-laki dan pengunjung tidak melakukan aktivitas apapun dalam radius 7 km dari pusat erupsi serta sektoral 8 km arah barat daya-barat laut.',
                    'Masyarakat agar tetap tenang dan mengikuti arahan Pemda serta BPBD setempat untuk evakuasi ke posko aman.',
                    'Masyarakat memakai masker/penutup hidung-mulut guna menghindari bahaya abu vulkanik pada sistem pernapasan.',
                ],
                'status_history' => [
                    ['level' => 4, 'label' => 'Awas', 'date' => '2026-12-01', 'note' => 'Peningkatan erupsi eksplosif signifikan'],
                    ['level' => 3, 'label' => 'Siaga', 'date' => '2026-11-15', 'note' => 'Peningkatan kegempaan vulkanik dalam'],
                ],
                'source_url' => 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas/lewotobi-laki-laki',
                'fetched_at' => now(),
                'is_simulated' => false,
            ],
        ];

        foreach ($volcanoes as $data) {
            Volcano::updateOrCreate(['slug' => $data['slug']], $data);
        }
    }
}
