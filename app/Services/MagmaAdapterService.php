<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\VolcanoLevel;
use App\Models\Earthquake;
use App\Models\Volcano;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class MagmaAdapterService
{
    public function __construct(
        public NotificationService $notificationService,
        public MagmaPublicApiService $publicApiService,
        public MagmaPrivateApiService $privateApiService,
    ) {}

    /**
     * Poll upstream MAGMA API:
     * 1. Private API v2 (when configured) — full Indonesian active volcano list + VAR reports + real-time earthquakes,
     *    enriched with live CAP VONA color codes when public API is enabled.
     * 2. Public CAP v1.2 API fallback when Private API is not configured.
     * 3. Graceful cached snapshot retention on upstream failure.
     *
     * @return array{source: string, volcanoes_synced: int, earthquakes_synced: int, level_changes: int, latency_ms: int, error: ?string}
     */
    public function sync(): array
    {
        $startedAt = microtime(true);

        if ($this->privateApiService->isConfigured()) {
            return $this->syncViaPrivateApiV2($startedAt);
        }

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

    /**
     * Sync full volcanoes (list + VAR) and real-time earthquake studies via MAGMA Private API v2.
     *
     * @return array{source: string, volcanoes_synced: int, earthquakes_synced: int, level_changes: int, latency_ms: int, error: ?string}
     */
    private function syncViaPrivateApiV2(float $startedAt): array
    {
        $volcanoesSynced = 0;
        $earthquakesSynced = 0;
        $levelChanges = 0;
        $error = null;

        try {
            $volcanoList = $this->privateApiService->volcanoList();
            $varList = $this->privateApiService->volcanoVarList();
            $quakes = $this->privateApiService->earthquakes(15);

            // Map VAR reports by volcano code and normalized slug for fast O(1) lookup
            $varByCode = [];
            $varBySlug = [];
            foreach ($varList as $varRow) {
                $ga = is_array($varRow['gunung_api'] ?? null) ? $varRow['gunung_api'] : [];
                $code = strtoupper(trim((string) ($ga['code'] ?? '')));
                $slug = Str::slug((string) ($ga['nama'] ?? ''));
                if ($code !== '') {
                    $varByCode[$code] = $varRow;
                }
                if ($slug !== '') {
                    $varBySlug[$slug] = $varRow;
                }
            }

            // Optional VONA color overlay from Public CAP feed
            $vonaBySlug = [];
            if ($this->publicApiService->isEnabled()) {
                $capFeed = $this->publicApiService->capFeed(limit: 40, enrichLimit: 8);
                foreach (($capFeed['analytics']['volcano_activity'] ?? []) as $act) {
                    if (! empty($act['volcano_name']) && ! empty($act['latest_aviation_color'])) {
                        $vonaBySlug[Str::slug((string) $act['volcano_name'])] = (string) $act['latest_aviation_color'];
                    }
                }
            }

            foreach ($volcanoList as $raw) {
                $rawName = trim((string) ($raw['ga_nama_gapi'] ?? ''));
                if ($rawName === '') {
                    continue;
                }

                $slug = Str::slug($rawName);
                if ($slug === '') {
                    continue;
                }

                $existing = Volcano::where('slug', $slug)->first();
                if ($existing !== null && $existing->is_simulated) {
                    continue;
                }

                $code = strtoupper(trim((string) ($raw['ga_code'] ?? '')));
                $var = $varByCode[$code] ?? $varBySlug[$slug] ?? null;
                $laporan = is_array($var['laporan_terakhir'] ?? null) ? $var['laporan_terakhir'] : null;

                $statusInt = (int) ($raw['ga_status'] ?? ($var['gunung_api']['status'] ?? 1));
                $newLevel = VolcanoLevel::tryFrom($statusInt) ?? VolcanoLevel::Normal;
                $previousLevel = $existing?->level;

                $reportParts = [];
                if ($laporan !== null) {
                    $visual = $this->privateApiService->cleanHtmlText($laporan['visual']['deskripsi'] ?? null);
                    $klimat = $this->privateApiService->cleanHtmlText($laporan['klimatologi']['deskripsi'] ?? null);
                    $gempaArr = is_array($laporan['gempa']['deskripsi'] ?? null) ? $laporan['gempa']['deskripsi'] : [];
                    $gempaText = $this->privateApiService->cleanHtmlText(implode(' ', array_slice($gempaArr, 0, 3)));

                    if ($visual !== null) {
                        $reportParts[] = $visual;
                    }
                    if ($gempaText !== null) {
                        $reportParts[] = 'Kegempaan: '.$gempaText;
                    }
                    if ($klimat !== null) {
                        $reportParts[] = 'Klimatologi: '.$klimat;
                    }
                }
                $reportText = $reportParts !== [] ? implode(' ', $reportParts) : $existing?->report_text;

                $recommendations = $laporan !== null
                    ? $this->privateApiService->parseRecommendations($laporan['rekomendasi'] ?? null)
                    : [];
                if ($recommendations === [] && $existing !== null) {
                    $recommendations = $existing->recommendations ?? [];
                }

                $dangerRadius = $this->extractRadiusKm($recommendations)
                    ?? $existing?->danger_radius_km
                    ?? $newLevel->defaultDangerRadiusKm();

                $sinceDate = is_array($raw['since'] ?? null) ? ($raw['since']['date'] ?? null) : null;
                $updatedAtRaw = $laporan['tanggal'] ?? $sinceDate;
                $levelUpdatedAt = now();
                if (is_string($updatedAtRaw) && trim($updatedAtRaw) !== '') {
                    try {
                        $levelUpdatedAt = Carbon::parse($updatedAtRaw);
                    } catch (Throwable) {
                        $levelUpdatedAt = now();
                    }
                }

                $displayName = Str::startsWith(strtolower($rawName), 'gunung ')
                    ? $rawName
                    : 'Gunung '.$rawName;

                $vonaCode = $vonaBySlug[$slug]
                    ?? $existing?->vona_code
                    ?? ($newLevel === VolcanoLevel::Awas ? 'RED' : ($newLevel === VolcanoLevel::Siaga ? 'ORANGE' : ($newLevel === VolcanoLevel::Waspada ? 'YELLOW' : 'GREEN')));

                $volcano = Volcano::updateOrCreate(
                    ['slug' => $slug],
                    [
                        'name' => Str::limit($displayName, 250, ''),
                        'province' => Str::limit(trim((string) ($raw['ga_prov_gapi'] ?? $existing?->province ?? 'Indonesia')), 250, ''),
                        'elevation_m' => isset($raw['ga_elev_gapi']) && is_numeric($raw['ga_elev_gapi']) && (float) $raw['ga_elev_gapi'] >= 0
                            ? (int) round((float) $raw['ga_elev_gapi'])
                            : $existing?->elevation_m,
                        'lat' => isset($raw['ga_lat_gapi']) && is_numeric($raw['ga_lat_gapi'])
                            ? (float) $raw['ga_lat_gapi']
                            : ($existing?->lat ?? 0.0),
                        'lng' => isset($raw['ga_lon_gapi']) && is_numeric($raw['ga_lon_gapi'])
                            ? (float) $raw['ga_lon_gapi']
                            : ($existing?->lng ?? 0.0),
                        'level' => $newLevel,
                        'danger_radius_km' => $dangerRadius,
                        'vona_code' => $vonaCode,
                        'level_updated_at' => $levelUpdatedAt,
                        'report_text' => $reportText,
                        'recommendations' => $recommendations,
                        'source_url' => $code !== ''
                            ? 'https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas'
                            : ($existing?->source_url ?? 'https://magma.esdm.go.id'),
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

            if ($quakes !== []) {
                // Remove demo seeder earthquakes once live PVMBG earthquakes are synced
                Earthquake::where('external_id', 'like', 'MAGMA-EQ-20261209-%')->delete();

                foreach ($quakes as $rawQuake) {
                    $extId = trim((string) ($rawQuake['id'] ?? ''));
                    if ($extId === '') {
                        continue;
                    }

                    $occurredAt = now();
                    $rawDate = $rawQuake['local_datetime'] ?? $rawQuake['date'] ?? null;
                    if (is_string($rawDate) && trim($rawDate) !== '') {
                        try {
                            $tz = match (strtoupper((string) ($rawQuake['time_zone'] ?? $rawQuake['zone'] ?? 'WIB'))) {
                                'WITA' => 'Asia/Makassar',
                                'WIT' => 'Asia/Jayapura',
                                default => 'Asia/Jakarta',
                            };
                            $occurredAt = Carbon::parse($rawDate, $tz)->utc();
                        } catch (Throwable) {
                            $occurredAt = now();
                        }
                    }

                    $region = Str::limit(
                        $this->privateApiService->cleanHtmlText(
                            $rawQuake['kota_terdekat'] ?? $rawQuake['lokasi'] ?? $rawQuake['judul'] ?? null
                        ) ?? 'Indonesia',
                        240,
                    );

                    $feltRaw = $this->privateApiService->cleanHtmlText($rawQuake['intensitas'] ?? null)
                        ?? ($this->privateApiService->cleanHtmlText($rawQuake['deskripsi'] ?? null) ?? '');
                    $felt = Str::limit($feltRaw, 240);

                    $sourceUrl = Str::limit(
                        is_string($rawQuake['share']['url'] ?? null)
                            ? $rawQuake['share']['url']
                            : 'https://magma.esdm.go.id/v1/gempabumi-tsunami',
                        250,
                        '',
                    );

                    Earthquake::updateOrCreate(
                        ['external_id' => $extId],
                        [
                            'occurred_at' => $occurredAt,
                            'lat' => isset($rawQuake['latitude']) && is_numeric($rawQuake['latitude']) ? (float) $rawQuake['latitude'] : 0.0,
                            'lng' => isset($rawQuake['longitude']) && is_numeric($rawQuake['longitude']) ? (float) $rawQuake['longitude'] : 0.0,
                            'magnitude' => isset($rawQuake['magnitude']) && is_numeric($rawQuake['magnitude']) ? (float) $rawQuake['magnitude'] : 0.0,
                            'depth_km' => isset($rawQuake['kedalaman']) && is_numeric($rawQuake['kedalaman']) ? (float) $rawQuake['kedalaman'] : 10.0,
                            'region' => $region,
                            'tsunami_potential' => (bool) ($rawQuake['berpotensi_tsunami'] ?? false),
                            'felt_report' => $felt !== '' ? $felt : null,
                            'source_url' => $sourceUrl,
                            'fetched_at' => now(),
                        ]
                    );

                    $earthquakesSynced++;
                }
            }
        } catch (Throwable $exception) {
            $error = $exception->getMessage();
            Log::warning('MAGMA Private API v2 sync failed; retaining cached snapshots.', [
                'error' => $error,
            ]);
        }

        $latencyMs = (int) round((microtime(true) - $startedAt) * 1000);
        Log::info('MAGMA Private API v2 sync finished.', [
            'volcanoes_synced' => $volcanoesSynced,
            'earthquakes_synced' => $earthquakesSynced,
            'level_changes' => $levelChanges,
            'latency_ms' => $latencyMs,
            'error' => $error,
        ]);

        return [
            'source' => ($error === null && ($volcanoesSynced > 0 || $earthquakesSynced > 0))
                ? 'magma_private_v2'
                : 'snapshot_fallback',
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

    /**
     * Extract recommended safety radius in km from official PVMBG recommendation text.
     *
     * @param  list<string>  $recommendations
     */
    private function extractRadiusKm(array $recommendations): ?float
    {
        foreach ($recommendations as $line) {
            if (preg_match('/radius\s+(\d+(?:[.,]\d+)?)\s*km/i', $line, $matches) === 1) {
                $val = (float) str_replace(',', '.', $matches[1]);
                if ($val > 0 && $val <= 50) {
                    return $val;
                }
            }
        }

        return null;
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
