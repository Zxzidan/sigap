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
use Illuminate\Support\Str;
use Throwable;

class MagmaAdapterService
{
    public function __construct(
        public NotificationService $notificationService,
        public MagmaPublicApiService $publicApiService,
    ) {}

    /**
     * Poll upstream MAGMA API when configured (Private API v2 if credentials exist,
     * otherwise Public CAP v1.2 API), normalize into internal DB snapshots,
     * detect level diffs, and gracefully retain cached snapshots on failure.
     *
     * @return array{source: string, volcanoes_synced: int, earthquakes_synced: int, level_changes: int, latency_ms: int, error: ?string}
     */
    public function sync(): array
    {
        $startedAt = microtime(true);
        $baseUrl = (string) config('magma.base_url', '');

        if ($baseUrl === '') {
            if ($this->publicApiService->isEnabled()) {
                return $this->syncViaPublicCapApi($startedAt);
            }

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

            $timeout = (int) config('magma.timeout_seconds', 10);

            $volcanoResponse = Http::connectTimeout(4)
                ->timeout($timeout)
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

            $quakeResponse = Http::connectTimeout(4)
                ->timeout($timeout)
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

    /**
     * Sync live volcano records from an already-fetched Public CAP v1.2 feed payload.
     *
     * @param  array<string, mixed>  $feed
     * @return array{volcanoes_synced: int, level_changes: int}
     */
    public function syncFromCapFeed(array $feed): array
    {
        $volcanoesSynced = 0;
        $levelChanges = 0;

        /** @var list<array<string, mixed>> $alerts */
        $alerts = is_array($feed['alerts'] ?? null) ? $feed['alerts'] : [];
        if ($alerts === []) {
            return ['volcanoes_synced' => 0, 'level_changes' => 0];
        }

        /** @var array<string, array<string, mixed>> $grouped */
        $grouped = [];
        foreach ($alerts as $alert) {
            $rawName = trim((string) ($alert['volcano_name'] ?? ''));
            if ($rawName === '') {
                continue;
            }

            $slug = Str::slug($rawName);
            if ($slug === '') {
                continue;
            }

            /** @var array<string, mixed>|null $detail */
            $detail = is_array($alert['detail'] ?? null) ? $alert['detail'] : null;

            if (! isset($grouped[$slug])) {
                $grouped[$slug] = [
                    'slug' => $slug,
                    'raw_name' => $rawName,
                    'level' => null,
                    'vona_code' => null,
                    'report_text' => null,
                    'recommendations' => [],
                    'source_url' => null,
                    'updated_at' => $alert['updated_at'] ?? null,
                    'lat' => null,
                    'lng' => null,
                    'province' => null,
                    'circle_radius_km' => null,
                ];
            }

            $levelNum = $detail['level_number'] ?? $alert['level_number'] ?? null;
            if ($grouped[$slug]['level'] === null && is_int($levelNum)) {
                $grouped[$slug]['level'] = VolcanoLevel::tryFrom($levelNum);
            }

            $vonaCode = $detail['aviation_color_code'] ?? $alert['aviation_color_code'] ?? null;
            if ($grouped[$slug]['vona_code'] === null && is_string($vonaCode)) {
                $grouped[$slug]['vona_code'] = $vonaCode;
            }

            if ($grouped[$slug]['report_text'] === null) {
                $desc = trim((string) ($detail['description'] ?? $alert['summary'] ?? ''));
                if ($desc !== '') {
                    $grouped[$slug]['report_text'] = $desc;
                }
            }

            if ($grouped[$slug]['recommendations'] === [] && ! empty($detail['instructions']) && is_array($detail['instructions'])) {
                $grouped[$slug]['recommendations'] = array_values($detail['instructions']);
            }

            if ($grouped[$slug]['source_url'] === null && ! empty($detail['web'])) {
                $grouped[$slug]['source_url'] = (string) $detail['web'];
            }

            if ($grouped[$slug]['lat'] === null && isset($detail['lat'], $detail['lng']) && is_numeric($detail['lat']) && is_numeric($detail['lng'])) {
                $grouped[$slug]['lat'] = (float) $detail['lat'];
                $grouped[$slug]['lng'] = (float) $detail['lng'];
            }

            if ($grouped[$slug]['province'] === null && ! empty($detail['area_desc'])) {
                $grouped[$slug]['province'] = $this->extractProvinceFromAreaDesc((string) $detail['area_desc']);
            }

            if ($grouped[$slug]['circle_radius_km'] === null && isset($detail['circle_radius_km']) && is_numeric($detail['circle_radius_km'])) {
                $grouped[$slug]['circle_radius_km'] = (float) $detail['circle_radius_km'];
            }
        }

        foreach ($grouped as $slug => $item) {
            $existing = Volcano::where('slug', $slug)->first();
            if ($existing !== null && $existing->is_simulated) {
                continue;
            }

            /** @var VolcanoLevel|null $newLevel */
            $newLevel = $item['level'];
            $previousLevel = $existing?->level;

            if ($existing !== null) {
                $updates = [
                    'fetched_at' => now(),
                ];

                if ($newLevel !== null) {
                    $updates['level'] = $newLevel;
                }
                if ($item['vona_code'] !== null) {
                    $updates['vona_code'] = $item['vona_code'];
                }
                if ($item['report_text'] !== null) {
                    $updates['report_text'] = $item['report_text'];
                }
                if ($item['recommendations'] !== []) {
                    $updates['recommendations'] = $item['recommendations'];
                }
                if ($item['source_url'] !== null) {
                    $updates['source_url'] = $item['source_url'];
                }
                if ($item['updated_at'] !== null) {
                    $updates['level_updated_at'] = Carbon::parse((string) $item['updated_at']);
                }

                $existing->update($updates);
                $volcanoesSynced++;

                if ($newLevel !== null && $previousLevel !== null && $previousLevel !== $newLevel) {
                    $this->notificationService->handleVolcanoLevelChanged(
                        volcano: $existing->fresh() ?? $existing,
                        previousLevel: $previousLevel,
                        newLevel: $newLevel,
                        isSimulation: false,
                    );
                    $levelChanges++;
                }

                continue;
            }

            // Create a new active volcano entry from live CAP feed if coordinates are known
            if ($item['lat'] === null || $item['lng'] === null) {
                continue;
            }

            $resolvedLevel = $newLevel ?? VolcanoLevel::Waspada;
            $displayName = Str::startsWith(strtolower($item['raw_name']), 'gunung ')
                ? $item['raw_name']
                : 'Gunung '.$item['raw_name'];

            Volcano::create([
                'slug' => $slug,
                'name' => $displayName,
                'province' => $item['province'] ?? 'Indonesia',
                'elevation_m' => null,
                'lat' => $item['lat'],
                'lng' => $item['lng'],
                'level' => $resolvedLevel,
                'danger_radius_km' => $item['circle_radius_km'] ?? $resolvedLevel->defaultDangerRadiusKm(),
                'vona_code' => $item['vona_code'],
                'level_updated_at' => $item['updated_at'] !== null ? Carbon::parse((string) $item['updated_at']) : now(),
                'report_text' => $item['report_text'],
                'recommendations' => $item['recommendations'],
                'status_history' => [],
                'source_url' => $item['source_url'] ?? 'https://magma.esdm.go.id',
                'fetched_at' => now(),
                'is_simulated' => false,
            ]);

            $volcanoesSynced++;
        }

        return [
            'volcanoes_synced' => $volcanoesSynced,
            'level_changes' => $levelChanges,
        ];
    }

    /**
     * @return array{source: string, volcanoes_synced: int, earthquakes_synced: int, level_changes: int, latency_ms: int, error: ?string}
     */
    private function syncViaPublicCapApi(float $startedAt): array
    {
        $feed = $this->publicApiService->capFeed(limit: 40, enrichLimit: 12);

        if (! ($feed['available'] ?? false)) {
            $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);

            return [
                'source' => 'snapshot_fallback',
                'volcanoes_synced' => 0,
                'earthquakes_synced' => 0,
                'level_changes' => 0,
                'latency_ms' => $latencyMs,
                'error' => is_string($feed['error'] ?? null) ? $feed['error'] : 'MAGMA Public CAP Feed tidak tersedia.',
            ];
        }

        $stats = $this->syncFromCapFeed($feed);
        $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);

        Log::info('MAGMA Public CAP API sync finished.', [
            'volcanoes_synced' => $stats['volcanoes_synced'],
            'level_changes' => $stats['level_changes'],
            'latency_ms' => $latencyMs,
        ]);

        return [
            'source' => 'magma_public_cap',
            'volcanoes_synced' => $stats['volcanoes_synced'],
            'earthquakes_synced' => 0,
            'level_changes' => $stats['level_changes'],
            'latency_ms' => $latencyMs,
            'error' => null,
        ];
    }

    private function extractProvinceFromAreaDesc(string $areaDesc): string
    {
        if (preg_match('/\(([^)]+)\)/', $areaDesc, $matches) === 1) {
            $segments = array_map('trim', explode(',', $matches[1]));
            $last = end($segments);
            if (is_string($last) && $last !== '') {
                return $last;
            }
        }

        return 'Indonesia';
    }
}
