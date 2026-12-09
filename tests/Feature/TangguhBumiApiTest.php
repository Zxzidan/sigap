<?php

declare(strict_types=1);

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TangguhBumiApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_hazards_and_volcano_detail_endpoints_return_normalized_data(): void
    {
        $this->getJson('/api/hazards?lat=-8.1335&lng=113.1000&radius=250')
            ->assertOk()
            ->assertJsonStructure([
                'volcanoes',
                'earthquakes',
                'evacuation_points',
                'meta' => ['is_simulation_active', 'fetched_at', 'source'],
            ]);

        $this->getJson('/api/volcanoes/semeru?lat=-8.1335&lng=113.1000')
            ->assertOk()
            ->assertJsonPath('data.slug', 'semeru')
            ->assertJsonPath('ai_summary.badge', 'Ringkasan otomatis. Rujukan resmi: MAGMA.');
    }

    public function test_action_card_endpoint_returns_personalized_card(): void
    {
        $response = $this->postJson('/api/action-card', [
            'lat' => -8.1794,
            'lng' => 113.0631,
            'household' => [
                'members' => 4,
                'elderly' => 1,
                'children' => 2,
                'disability' => true,
                'pets' => false,
                'vehicle' => 'none',
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.subject_id', 'semeru')
            ->assertJsonPath('data.generated_by', 'template')
            ->assertJsonCount(3, 'data.actions');
    }

    public function test_push_subscription_lifecycle_and_privacy_geohash(): void
    {
        $create = $this->postJson('/api/push/subscribe', [
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/test-token-123',
            'keys' => ['p256dh' => 'k1', 'auth' => 'k2'],
            'lat' => -8.1335,
            'lng' => 113.2248,
            'volcano_ids' => ['semeru', 'bromo'],
        ]);

        $create->assertCreated();
        $id = $create->json('id');
        $this->assertSame(5, strlen((string) $create->json('area_geohash')));

        $this->deleteJson('/api/push/subscribe/'.$id)
            ->assertOk();
    }

    public function test_simulation_mode_triggers_level_change_and_resets_cleanly(): void
    {
        $this->postJson('/api/demo/simulate-level', [
            'volcano' => 'semeru',
            'level' => 3,
        ])->assertForbidden();

        $token = (string) config('magma.demo_token');

        $this->withHeader('X-Demo-Token', $token)
            ->postJson('/api/demo/simulate-level', [
                'volcano' => 'semeru',
                'level' => 3,
            ])
            ->assertOk()
            ->assertJsonPath('volcano.level', 3)
            ->assertJsonPath('volcano.is_simulated', true)
            ->assertJsonPath('notification.title', '[SIMULASI] G. Semeru: Siaga');

        $this->withHeader('X-Demo-Token', $token)
            ->postJson('/api/demo/reset')
            ->assertOk();

        $this->getJson('/api/volcanoes/semeru')
            ->assertOk()
            ->assertJsonPath('data.is_simulated', false);
    }

    public function test_telegram_bot_webhook_and_community_brief_work(): void
    {
        $this->postJson('/api/bot/telegram', [
            'message' => [
                'chat' => ['id' => 999123],
                'text' => '/status semeru',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('command', 'status')
            ->assertSee('Gunung Semeru');

        $this->getJson('/api/community/brief?volcano=semeru')
            ->assertOk()
            ->assertJsonPath('data.volcano', 'Gunung Semeru');
    }

    public function test_magma_poll_command_succeeds(): void
    {
        $this->artisan('magma:poll')->assertSuccessful();
    }
}
