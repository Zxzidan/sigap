<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Earthquake;
use Illuminate\Database\Seeder;

class EarthquakeSeeder extends Seeder
{
    public function run(): void
    {
        $earthquakes = [
            [
                'external_id' => 'MAGMA-EQ-20261209-01',
                'occurred_at' => now()->subMinutes(14),
                'lat' => -8.3820000,
                'lng' => 113.0910000,
                'magnitude' => 4.2,
                'depth_km' => 24.0,
                'region' => '32 km Barat Daya Lumajang, Jawa Timur',
                'tsunami_potential' => false,
                'felt_report' => 'II-III MMI Lumajang, II MMI Malang Selatan',
                'source_url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
                'fetched_at' => now(),
            ],
            [
                'external_id' => 'MAGMA-EQ-20261209-02',
                'occurred_at' => now()->subHours(2)->subMinutes(15),
                'lat' => -8.9540000,
                'lng' => 112.5210000,
                'magnitude' => 5.1,
                'depth_km' => 18.0,
                'region' => '88 km Selatan Kabupaten Malang, Jawa Timur',
                'tsunami_potential' => false,
                'felt_report' => 'III MMI Kepanjen, II-III MMI Blitar & Lumajang',
                'source_url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
                'fetched_at' => now(),
            ],
            [
                'external_id' => 'MAGMA-EQ-20261209-03',
                'occurred_at' => now()->subHours(5),
                'lat' => -8.4120000,
                'lng' => 110.3120000,
                'magnitude' => 4.7,
                'depth_km' => 31.0,
                'region' => '58 km Barat Daya Bantul, DI Yogyakarta',
                'tsunami_potential' => false,
                'felt_report' => 'II-III MMI Bantul, Sleman, Pacitan',
                'source_url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
                'fetched_at' => now(),
            ],
            [
                'external_id' => 'MAGMA-EQ-20261209-04',
                'occurred_at' => now()->subHours(9),
                'lat' => -8.7800000,
                'lng' => 115.2200000,
                'magnitude' => 3.8,
                'depth_km' => 45.0,
                'region' => '18 km Tenggara Kuta Selatan, Bali',
                'tsunami_potential' => false,
                'felt_report' => 'II MMI Denpasar',
                'source_url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
                'fetched_at' => now(),
            ],
        ];

        foreach ($earthquakes as $data) {
            Earthquake::updateOrCreate(['external_id' => $data['external_id']], $data);
        }
    }
}
