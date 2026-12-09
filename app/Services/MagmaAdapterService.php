<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\HazardType;
use App\Enums\VolcanoLevel;
use App\Models\Earthquake;
use App\Models\Volcano;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class MagmaAdapterService
{
    public function __construct(
        public NotificationService $notificationService,
    ) {}

    /**
     * Poll upstream MAGMA API when configured, normalize into internal DB snapshots,
     * detect level diffs, and gracefully retain cached snapshots on failure.
     *
     * @return array{source: string, volcanoes_synced: int, earthquakes_synced: int, level_changes: int, latency_ms: int, error: ?string}
     */
    public function sync(): array
    {
        $startedAt = microtime(true);
        $baseUrl = (string) config('magma.base_url', '');

        if ($baseUrl === '') {
            $now = now();
            Volcano::where('is_simulated', false)->update(['fetched_at' => $now]);
            Earthquake::query()->update(['fetched_at' => $now]);

            return [
                'source' => 'cached_fixture',
                'volcanoes_synced' => Volcano::count(),
                'earthquakes_synced' => Earthquake::count(),
                'level_changes' => 0,
                'latency_ms' => (int) round((microtime(true) - $startedAt) * 1000),
                'error' => null,
            ];
        }

        $volcanoesSynced = 0;
        $earthquakesSynced = 0;
        $levelChanges = 0;
        $error = null;

        try {
            $headers = [];
            $apiKey = (string) config('magma.api_key', '');
            if ($apiKey !== '') {
                $headers['Authorization'] = 'Bearer '.$apiKey;
            }

            $timeout = (int) config('magma.timeout_seconds', 8);

            $volcanoResponse = Http::timeout($timeout)
                ->withHeaders($headers)
                ->acceptJson()
                ->get(rtrim($baseUrl, '/').'/volcanoes');

            if ($volcanoResponse->successful()) {
                $items = $volcanoResponse->json('data') ?? $volcanoResponse->json();
                if (is_array($items)) {
                    foreach ($items as $raw) {
                        if (! is_array($raw) || empty($raw['slug']) || empty($raw['name'])) {
                            continue;
                        }

                        $existing = Volcano::where('slug', (string) $raw['slug'])->first();
                        if ($existing && $existing->is_simulated) {
                            continue;
                        }

                        $newLevel = VolcanoLevel::tryFrom((int) ($raw['level'] ?? 1)) ?? VolcanoLevel::Normal;
                        $previousLevel = $existing?->level;

                        $volcano = Volcano::updateOrCreate(
                            ['slug' => (string) $raw['slug']],
                            [
                                'name' => (string) $raw['name'],
                                'province' => (string) ($raw['province'] ?? 'Indonesia'),
                                'elevation_m' => isset($raw['elevation_m']) ? (int) $raw['elevation_m'] : null,
                                'lat' => (float) ($raw['lat'] ?? 0),
                                'lng' => (float) ($raw['lng'] ?? 0),
                                'level' => $newLevel,
                                'danger_radius_km' => (float) ($raw['danger_radius_km'] ?? $newLevel->defaultDangerRadiusKm()),
                                'vona_code' => isset($raw['vona_code']) ? (string) $raw['vona_code'] : null,
                                'level_updated_at' => isset($raw['level_updated_at']) ? Carbon::parse((string) $raw['level_updated_at']) : now(),
                                'report_text' => isset($raw['report_text']) ? (string) $raw['report_text'] : null,
                                'recommendations' => is_array($raw['recommendations'] ?? null) ? $raw['recommendations'] : [],
                                'source_url' => (string) ($raw['source_url'] ?? 'https://magma.esdm.go.id'),
                                'fetched_at' => now(),
                            ]
                        );

                        $volcanoesSynced++;

                        if ($previousLevel !== null && $previousLevel !== $newLevel) {
                            $this->notificationService->handleVolcanoLevelChanged(
                                volcano: $volcano,
                                previousLevel: $previousLevel,
                                newLevel: $newLevel,
                                isSimulation: false,
                            );
                            $levelChanges++;
                        }
                    }
                }
            }

            $quakeResponse = Http::timeout($timeout)
                ->withHeaders($headers)
                ->acceptJson()
                ->get(rtrim($baseUrl, '/').'/earthquakes');

            if ($quakeResponse->successful()) {
                $quakes = $quakeResponse->json('data') ?? $quakeResponse->json();
                if (is_array($quakes)) {
                    foreach ($quakes as $raw) {
                        if (! is_array($raw) || empty($raw['id'])) {
                            continue;
                        }

                        Earthquake::updateOrCreate(
                            ['external_id' => (string) $raw['id']],
                            [
                                'occurred_at' => isset($raw['time']) ? Carbon::parse((string) $raw['time']) : now(),
                                'lat' => (float) ($raw['lat'] ?? 0),
                                'lng' => (float) ($raw['lng'] ?? 0),
                                'magnitude' => (float) ($raw['magnitude'] ?? 0),
                                'depth_km' => (float) ($raw['depth_km'] ?? $raw['depthKm'] ?? 10),
                                'region' => (string) ($raw['region'] ?? 'Indonesia'),
                                'tsunami_potential' => (bool) ($raw['tsunami_potential'] ?? $raw['tsunamiPotential'] ?? false),
                                'felt_report' => isset($raw['felt_report']) ? (string) $raw['felt_report'] : null,
                                'source_url' => (string) ($raw['source_url'] ?? 'https://magma.esdm.go.id/v1/gempabumi-tsunami'),
                                'fetched_at' => now(),
                            ]
                        );
                        $earthquakesSynced++;
                    }
                }
            }
        } catch (Throwable $exception) {
            $error = $exception->getMessage();
            Log::warning('MAGMA API sync failed; retaining cached snapshots.', [
                'error' => $error,
                'hazard' => HazardType::Volcano->value,
            ]);
        }

        $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);
        Log::info('MAGMA adapter sync finished.', [
            'volcanoes_synced' => $volcanoesSynced,
            'earthquakes_synced' => $earthquakesSynced,
            'level_changes' => $levelChanges,
            'latency_ms' => $latencyMs,
            'error' => $error,
        ]);

        return [
            'source' => $error === null ? 'magma_live' : 'snapshot_fallback',
            'volcanoes_synced' => $volcanoesSynced,
            'earthquakes_synced' => $earthquakesSynced,
            'level_changes' => $levelChanges,
            'latency_ms' => $latencyMs,
            'error' => $error,
        ];
    }
}
