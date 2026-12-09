<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Earthquake;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Earthquake>
 */
class EarthquakeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'external_id' => 'EQ-'.fake()->unique()->numerify('########'),
            'occurred_at' => now()->subMinutes(fake()->numberBetween(5, 300)),
            'lat' => fake()->latitude(-9.2, -7.2),
            'lng' => fake()->longitude(110.5, 114.2),
            'magnitude' => fake()->randomFloat(1, 3.2, 5.8),
            'depth_km' => fake()->numberBetween(10, 120),
            'region' => '32 km Barat Daya Lumajang, Jawa Timur',
            'tsunami_potential' => false,
            'felt_report' => 'II-III MMI Lumajang',
            'source_url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
            'fetched_at' => now(),
        ];
    }
}
