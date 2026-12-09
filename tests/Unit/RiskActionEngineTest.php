<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\VolcanoLevel;
use App\Models\Volcano;
use App\Services\AiSummaryService;
use App\Services\GeoService;
use App\Services\RiskActionEngine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RiskActionEngineTest extends TestCase
{
    use RefreshDatabase;

    public function test_geo_service_computes_haversine_distance_and_privacy_geohash(): void
    {
        $geo = new GeoService;

        $distance = $geo->distanceKm(-8.1077, 112.9224, -8.1335, 113.2248);
        $this->assertGreaterThan(25.0, $distance);
        $this->assertLessThan(40.0, $distance);

        $geohash = $geo->encodeGeohash(-8.1335, 113.2248, 5);
        $this->assertSame(5, strlen($geohash));
    }

    public function test_action_card_personalizes_for_elderly_and_never_says_anda_aman(): void
    {
        Volcano::factory()->create([
            'slug' => 'semeru',
            'name' => 'Gunung Semeru',
            'lat' => -8.1077,
            'lng' => 112.9224,
            'level' => VolcanoLevel::Siaga,
            'danger_radius_km' => 13.0,
        ]);

        $engine = app(RiskActionEngine::class);
        $card = $engine->generate(-8.1335, 113.1000, [
            'members' => 4,
            'elderly' => 2,
            'children' => 1,
            'disability' => false,
            'pets' => false,
            'vehicle' => 'motor',
        ]);

        $this->assertSame('VOLCANO', $card['hazard']);
        $this->assertSame(3, $card['level']);
        $this->assertSame('template', $card['generated_by']);
        $this->assertCount(3, $card['actions']);
        $this->assertStringContainsString('2 lansia', implode(' ', $card['actions']));
        $this->assertStringNotContainsStringIgnoringCase('anda aman', $card['meaning']);
        $this->assertStringContainsString('di luar zona bahaya', $card['meaning']);
    }

    public function test_action_card_returns_general_guidance_when_location_missing(): void
    {
        $engine = app(RiskActionEngine::class);
        $card = $engine->generate(null, null);

        $this->assertSame('Panduan Umum', $card['level_label']);
        $this->assertCount(3, $card['actions']);
    }

    public function test_ai_summary_guardrail_rejects_fabricated_numbers(): void
    {
        $service = new AiSummaryService;

        $source = 'Kolom abu teramati setinggi 500 meter di atas puncak dengan radius bahaya 8 km.';
        $this->assertTrue($service->passesNumericGuardrail($source, 'Kolom abu mencapai 500 meter, jauhi radius 8 km.'));
        $this->assertFalse($service->passesNumericGuardrail($source, 'Kolom abu mencapai 900 meter, jauhi radius 25 km.'));
    }
}
