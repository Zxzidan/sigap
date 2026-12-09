<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\EvacuationPoint;
use App\Models\Volcano;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EvacuationPoint>
 */
class EvacuationPointFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'volcano_id' => Volcano::factory(),
            'name' => 'Posko Evakuasi '.fake()->streetName(),
            'district' => 'Candipuro, Lumajang',
            'address' => fake()->address(),
            'lat' => fake()->latitude(-8.3, -8.1),
            'lng' => fake()->longitude(112.9, 113.2),
            'capacity' => fake()->numberBetween(150, 600),
            'facilities' => ['Air bersih', 'Tenda', 'Pos Kesehatan', 'Akses disabilitas'],
            'contact_phone' => '0334-882749',
            'source' => 'BPBD / Data Kurasi Demo',
        ];
    }
}
