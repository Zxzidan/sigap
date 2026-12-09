<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\VolcanoLevel;
use App\Models\Volcano;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Volcano>
 */
class VolcanoFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Gunung '.fake()->unique()->city();

        return [
            'slug' => Str::slug($name),
            'name' => $name,
            'province' => 'Jawa Timur',
            'elevation_m' => fake()->numberBetween(1500, 3676),
            'lat' => fake()->latitude(-8.5, -7.0),
            'lng' => fake()->longitude(110.0, 114.5),
            'level' => VolcanoLevel::Waspada,
            'danger_radius_km' => 5.0,
            'vona_code' => 'YELLOW',
            'level_updated_at' => now()->subHours(2),
            'report_text' => 'Aktivitas vulkanik teramati stabil dengan hembusan asap putih tipis setinggi 200 m di atas puncak.',
            'recommendations' => [
                'Masyarakat tidak beraktivitas dalam radius 5 km dari puncak.',
                'Waspada terhadap potensi aliran lahar di sepanjang sungai yang berhulu di puncak.',
            ],
            'status_history' => [
                ['level' => 2, 'label' => 'Waspada', 'date' => now()->subDays(10)->toDateString(), 'note' => 'Pembaruan berkala PVMBG'],
            ],
            'source_url' => 'https://magma.esdm.go.id',
            'fetched_at' => now(),
            'is_simulated' => false,
        ];
    }
}
