<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\PushSubscription;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PushSubscription>
 */
class PushSubscriptionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $endpoint = 'https://fcm.googleapis.com/fcm/send/'.fake()->unique()->sha1();

        return [
            'endpoint' => $endpoint,
            'endpoint_hash' => hash('sha256', $endpoint),
            'keys' => ['p256dh' => 'demo-key', 'auth' => 'demo-auth'],
            'area_geohash' => 'qw3x8',
            'volcano_ids' => ['semeru'],
            'hazards' => ['VOLCANO', 'EARTHQUAKE'],
            'min_magnitude' => 4.5,
            'quiet_hours' => ['22:00', '06:00'],
            'telegram_chat_id' => null,
        ];
    }
}
