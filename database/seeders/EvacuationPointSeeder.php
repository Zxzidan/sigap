<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\EvacuationPoint;
use App\Models\Volcano;
use Illuminate\Database\Seeder;

class EvacuationPointSeeder extends Seeder
{
    public function run(): void
    {
        $semeru = Volcano::where('slug', 'semeru')->first();
        $merapi = Volcano::where('slug', 'merapi')->first();
        $bromo = Volcano::where('slug', 'bromo')->first();

        $points = [
            [
                'volcano_id' => $semeru?->id,
                'name' => 'Lapangan Desa Penanggal (Posko Utama Candipuro)',
                'district' => 'Candipuro, Lumajang',
                'address' => 'Jl. Raya Penanggal, Kec. Candipuro, Kab. Lumajang, Jawa Timur',
                'lat' => -8.1794000,
                'lng' => 113.0631000,
                'capacity' => 500,
                'facilities' => ['Tenda pengungsian', 'Dapur umum', 'Pos Kesehatan 24 jam', 'Air bersih & MCK', 'Jalur kursi roda'],
                'contact_phone' => '0334-882749',
                'source' => 'BPBD Kab. Lumajang (Data Kurasi Demo)',
            ],
            [
                'volcano_id' => $semeru?->id,
                'name' => 'Balai Desa Sumbermujur & Huntara',
                'district' => 'Candipuro, Lumajang',
                'address' => 'Desa Sumbermujur, Kec. Candipuro, Kab. Lumajang, Jawa Timur',
                'lat' => -8.1652000,
                'lng' => 113.0518000,
                'capacity' => 350,
                'facilities' => ['Hunian sementara', 'Ruang ramah lansia & anak', 'Air bersih', 'Listrik cadangan'],
                'contact_phone' => '0334-882749',
                'source' => 'BPBD Kab. Lumajang (Data Kurasi Demo)',
            ],
            [
                'volcano_id' => $semeru?->id,
                'name' => 'SMPN 2 Pronojiwo (Titik Evakuasi Barat Daya)',
                'district' => 'Pronojiwo, Lumajang',
                'address' => 'Jl. Raya Pronojiwo, Kec. Pronojiwo, Kab. Lumajang, Jawa Timur',
                'lat' => -8.2191000,
                'lng' => 112.9367000,
                'capacity' => 300,
                'facilities' => ['Ruang kelas terlindung abu', 'Air bersih', 'Pos P3K', 'Parkir ambulans'],
                'contact_phone' => '0334-590112',
                'source' => 'BPBD Kab. Lumajang (Data Kurasi Demo)',
            ],
            [
                'volcano_id' => $semeru?->id,
                'name' => 'GOR Wira Bhakti Lumajang (Zona Aman Kota)',
                'district' => 'Lumajang Kota',
                'address' => 'Jl. Jenderal Ahmad Yani, Tompokersan, Kab. Lumajang',
                'lat' => -8.1335000,
                'lng' => 113.2248000,
                'capacity' => 1200,
                'facilities' => ['Gedung tertutup', 'Pos Medis BPBD', 'Logistik terpusat', 'Akses disabilitas penuh'],
                'contact_phone' => '112',
                'source' => 'BPBD Kab. Lumajang (Data Kurasi Demo)',
            ],
            [
                'volcano_id' => $bromo?->id,
                'name' => 'Balai Desa Ngadisari (Posko Sukapura)',
                'district' => 'Sukapura, Probolinggo',
                'address' => 'Desa Ngadisari, Kec. Sukapura, Kab. Probolinggo, Jawa Timur',
                'lat' => -7.9162000,
                'lng' => 112.9768000,
                'capacity' => 250,
                'facilities' => ['Ruang evakuasi', 'Masker & P3K', 'Air bersih'],
                'contact_phone' => '0335-421112',
                'source' => 'BPBD Kab. Probolinggo (Data Kurasi Demo)',
            ],
            [
                'volcano_id' => $merapi?->id,
                'name' => 'Barak Pengungsian Glagaharjo',
                'district' => 'Cangkringan, Sleman',
                'address' => 'Glagaharjo, Kec. Cangkringan, Kab. Sleman, DI Yogyakarta',
                'lat' => -7.6378000,
                'lng' => 110.4642000,
                'capacity' => 400,
                'facilities' => ['Barak permanen', 'Kandang ternak komunal', 'Pos Kesehatan', 'Bilik lansia & ibu menyusui'],
                'contact_phone' => '0274-868504',
                'source' => 'BPBD Kab. Sleman (Data Kurasi Demo)',
            ],
        ];

        foreach ($points as $point) {
            EvacuationPoint::updateOrCreate(
                ['name' => $point['name'], 'district' => $point['district']],
                $point
            );
        }
    }
}
