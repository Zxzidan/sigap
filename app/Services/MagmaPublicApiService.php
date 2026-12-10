<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\VolcanoLevel;
use Carbon\Carbon;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use SimpleXMLElement;
use Throwable;

class MagmaPublicApiService
{
    private const float MIN_LAT = -11.5;

    private const float MAX_LAT = 6.5;

    private const float MIN_LNG = 94.5;

    private const float MAX_LNG = 141.5;

    private const int LOCATION_CACHE_TTL_SECONDS = 900;

    private const int FEED_CACHE_TTL_SECONDS = 60;

    private const int CAP_DETAIL_CACHE_TTL_SECONDS = 21600;

    private const int MAP_LAYERS_CACHE_TTL_SECONDS = 3600;

    public function isEnabled(): bool
    {
        return (bool) config('magma.public_enabled', true) && $this->baseUrl() !== '';
    }

    public function baseUrl(): string
    {
        return rtrim((string) config('magma.public_base_url', 'https://vsi.esdm.go.id/data'), '/');
    }

    /**
     * Point-in-polygon Geohazard Location Awareness lookup (Public, no auth).
     * Endpoint: GET /api/public/geohazard/my-location?lat=...&lng=...
     *
     * @return array<string, mixed>
     */
    public function locationAwareness(float $lat, float $lng): array
    {
        $endpoint = '/api/public/geohazard/my-location';

        if (! $this->isWithinIndonesia($lat, $lng)) {
            return $this->emptyLocationPayload($lat, $lng, $endpoint, 'outside_indonesia', 'Koordinat berada di luar cakupan wilayah Indonesia (-11.5..6.5, 94.5..141.5).');
        }

        if (! $this->isEnabled()) {
            return $this->emptyLocationPayload($lat, $lng, $endpoint, 'disabled', 'Integrasi MAGMA Public API sedang dinonaktifkan.');
        }

        $cacheKey = sprintf('magma:public:location:%.3f:%.3f', $lat, $lng);

        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $response = $this->httpClient()
                ->acceptJson()
                ->get($this->baseUrl().$endpoint, [
                    'lat' => round($lat, 5),
                    'lng' => round($lng, 5),
                ]);

            if (! $response->successful()) {
                return $this->emptyLocationPayload(
                    $lat,
                    $lng,
                    $endpoint,
                    'upstream_error',
                    'MAGMA Geospatial API mengembalikan status HTTP '.$response->status().'.'
                );
            }

            /** @var array<string, mixed> $json */
            $json = $response->json() ?? [];
            if (! ($json['success'] ?? false) || ! is_array($json['data'] ?? null)) {
                return $this->emptyLocationPayload(
                    $lat,
                    $lng,
                    $endpoint,
                    'invalid_payload',
                    'Format respons MAGMA Geospatial API tidak sesuai.'
                );
            }

            $normalized = $this->normalizeLocationAwareness($lat, $lng, $endpoint, $json['data']);
            Cache::put($cacheKey, $normalized, self::LOCATION_CACHE_TTL_SECONDS);

            return $normalized;
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public Location Awareness request failed.', [
                'lat' => $lat,
                'lng' => $lng,
                'error' => $exception->getMessage(),
            ]);

            return $this->emptyLocationPayload(
                $lat,
                $lng,
                $endpoint,
                'connection_failed',
                'Layanan MAGMA Public Geospatial API sedang tidak dapat dijangkau.'
            );
        }
    }

    /**
     * Fetch and enrich curated CAP v1.2 Atom feed of latest VEN and VONA alerts (Public, no auth).
     * Endpoints:
     * - GET /api/public/cap/feed
     * - GET /api/public/cap/ven/{uuid}
     * - GET /api/public/cap/vona/{noticeNumber}
     *
     * @return array<string, mixed>
     */
    public function capFeed(int $limit = 30, int $enrichLimit = 10): array
    {
        $limit = max(1, min(50, $limit));
        $enrichLimit = max(0, min(20, $enrichLimit));
        $endpoint = '/api/public/cap/feed';

        if (! $this->isEnabled()) {
            return $this->emptyCapFeedPayload($endpoint, 'disabled', 'Integrasi MAGMA Public CAP API sedang dinonaktifkan.');
        }

        $cacheKey = sprintf('magma:public:cap-feed:%d:%d', $limit, $enrichLimit);

        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $response = $this->httpClient()
                ->withHeaders(['Accept' => 'application/atom+xml, application/xml, text/xml'])
                ->get($this->baseUrl().$endpoint);

            if (! $response->successful()) {
                return $this->emptyCapFeedPayload($endpoint, 'upstream_error', 'MAGMA CAP Feed mengembalikan status HTTP '.$response->status().'.');
            }

            $parsedFeed = $this->parseAtomFeed($response->body());
            if ($parsedFeed === null) {
                return $this->emptyCapFeedPayload($endpoint, 'invalid_xml', 'Format Atom XML CAP Feed tidak dapat diparsing.');
            }

            $entries = array_slice($parsedFeed['entries'], 0, $limit);
            $enrichedDetails = $this->fetchCapDetailsConcurrently($entries, $enrichLimit);

            $mergedEntries = array_map(function (array $entry) use ($enrichedDetails): array {
                $detailKey = $entry['type'].':'.$entry['identifier'];
                if (isset($enrichedDetails[$detailKey])) {
                    return array_merge($entry, [
                        'enriched' => true,
                        'detail' => $enrichedDetails[$detailKey],
                    ]);
                }

                return array_merge($entry, [
                    'enriched' => false,
                    'detail' => null,
                ]);
            }, $entries);

            $payload = [
                'available' => true,
                'source' => 'MAGMA Public CAP v1.2 API · PVMBG',
                'endpoint' => $endpoint,
                'feed_title' => $parsedFeed['title'],
                'feed_updated_at' => $parsedFeed['updated'],
                'fetched_at' => now()->toIso8601String(),
                'error' => null,
                'analytics' => $this->buildCapAnalytics($mergedEntries),
                'alerts' => $mergedEntries,
            ];

            Cache::put($cacheKey, $payload, self::FEED_CACHE_TTL_SECONDS);

            return $payload;
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public CAP Feed request failed.', [
                'error' => $exception->getMessage(),
            ]);

            return $this->emptyCapFeedPayload($endpoint, 'connection_failed', 'MAGMA Public CAP Feed sedang tidak dapat dijangkau.');
        }
    }

    /**
     * Fetch a single CAP v1.2 XML alert (VEN by UUID or VONA by Notice Number).
     *
     * @return array<string, mixed>|null
     */
    public function capAlertDetail(string $type, string $identifier): ?array
    {
        if (! $this->isEnabled() || ! in_array($type, ['ven', 'vona'], true)) {
            return null;
        }

        $cacheKey = "magma:public:cap:detail:{$type}:{$identifier}";

        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $url = $this->baseUrl()."/api/public/cap/{$type}/".rawurlencode($identifier);

        try {
            $response = $this->httpClient()
                ->withHeaders(['Accept' => 'application/xml, text/xml'])
                ->get($url);

            if (! $response->successful()) {
                return null;
            }

            $parsed = $this->parseCapAlertXml($response->body(), $type);
            if ($parsed !== null) {
                Cache::put($cacheKey, $parsed, self::CAP_DETAIL_CACHE_TTL_SECONDS);
            }

            return $parsed;
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public CAP detail request failed.', [
                'type' => $type,
                'identifier' => $identifier,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Fetch latest VONA CAP v1.2 XML for a volcano by Smithsonian ID.
     * Endpoint: GET /api/public/cap/vona/latest/{smithsonianId}
     *
     * @return array<string, mixed>|null
     */
    public function latestVonaBySmithsonian(string $smithsonianId): ?array
    {
        if (! $this->isEnabled()) {
            return null;
        }

        $cacheKey = "magma:public:cap:vona:smithsonian:{$smithsonianId}";

        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $url = $this->baseUrl().'/api/public/cap/vona/latest/'.rawurlencode($smithsonianId);

        try {
            $response = $this->httpClient()
                ->withHeaders(['Accept' => 'application/xml, text/xml'])
                ->get($url);

            if (! $response->successful()) {
                return null;
            }

            $parsed = $this->parseCapAlertXml($response->body(), 'vona');
            if ($parsed !== null) {
                Cache::put($cacheKey, $parsed, self::FEED_CACHE_TTL_SECONDS);
            }

            return $parsed;
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public latest VONA by Smithsonian ID failed.', [
                'smithsonian_id' => $smithsonianId,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Fetch allowed GeoServer WMS workspaces & public WMS integration metadata.
     * Endpoint: GET /api/public/geohazard/map-layer/layers
     *
     * @return array<string, mixed>
     */
    public function mapLayers(): array
    {
        $endpoint = '/api/public/geohazard/map-layer/layers';
        $wmsUrl = $this->baseUrl().'/api/public/geohazard/map-layer/wms';
        $defaultLayer = (string) config('magma.public_wms_default_layer', 'stakeholder_pvmbg:Jabar_Zonasi');

        $fallback = [
            'available' => false,
            'source' => 'MAGMA Public Geospatial WMS · PVMBG',
            'endpoint' => $endpoint,
            'wms_url' => $wmsUrl,
            'wms_version' => '1.1.1',
            'tiled' => true,
            'workspaces' => ['pmbgi', 'stakeholder_pvmbg'],
            'layers' => [],
            'featured_layers' => [
                [
                    'id' => $defaultLayer,
                    'label' => 'Zonasi Bahaya Geologi Jawa Barat (Contoh WMS PVMBG)',
                    'workspace' => 'stakeholder_pvmbg',
                    'center' => ['lat' => -6.9175, 'lng' => 107.6191, 'zoom' => 9],
                ],
            ],
            'fetched_at' => now()->toIso8601String(),
        ];

        if (! $this->isEnabled()) {
            return $fallback;
        }

        $cacheKey = 'magma:public:map-layers';

        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $response = $this->httpClient()
                ->acceptJson()
                ->get($this->baseUrl().$endpoint);

            if (! $response->successful()) {
                return $fallback;
            }

            /** @var array<string, mixed> $json */
            $json = $response->json() ?? [];
            $data = is_array($json['data'] ?? null) ? $json['data'] : [];

            $payload = [
                'available' => true,
                'source' => 'MAGMA Public Geospatial WMS · PVMBG',
                'endpoint' => $endpoint,
                'wms_url' => $wmsUrl,
                'wms_version' => '1.1.1',
                'tiled' => true,
                'workspaces' => array_values(array_filter((array) ($data['workspaces'] ?? []), 'is_string')),
                'layers' => array_values(array_filter((array) ($data['layers'] ?? []), 'is_string')),
                'featured_layers' => $fallback['featured_layers'],
                'fetched_at' => now()->toIso8601String(),
            ];

            Cache::put($cacheKey, $payload, self::MAP_LAYERS_CACHE_TTL_SECONDS);

            return $payload;
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public map-layers request failed.', [
                'error' => $exception->getMessage(),
            ]);

            return $fallback;
        }
    }

    /**
     * Parse alert level text (e.g. "Level III (Siaga)") into VolcanoLevel enum.
     */
    public function parseAlertLevel(?string $text): ?VolcanoLevel
    {
        if ($text === null || trim($text) === '') {
            return null;
        }

        $normalized = strtolower($text);

        if (str_contains($normalized, 'awas') || preg_match('/\blevel\s*iv\b/', $normalized) === 1 || preg_match('/\blevel\s*4\b/', $normalized) === 1) {
            return VolcanoLevel::Awas;
        }
        if (str_contains($normalized, 'siaga') || preg_match('/\blevel\s*iii\b/', $normalized) === 1 || preg_match('/\blevel\s*3\b/', $normalized) === 1) {
            return VolcanoLevel::Siaga;
        }
        if (str_contains($normalized, 'waspada') || preg_match('/\blevel\s*ii\b/', $normalized) === 1 || preg_match('/\blevel\s*2\b/', $normalized) === 1) {
            return VolcanoLevel::Waspada;
        }
        if (str_contains($normalized, 'normal') || preg_match('/\blevel\s*i\b/', $normalized) === 1 || preg_match('/\blevel\s*1\b/', $normalized) === 1) {
            return VolcanoLevel::Normal;
        }

        return null;
    }

    private function isWithinIndonesia(float $lat, float $lng): bool
    {
        return $lat >= self::MIN_LAT && $lat <= self::MAX_LAT && $lng >= self::MIN_LNG && $lng <= self::MAX_LNG;
    }

    private function httpClient(): PendingRequest
    {
        $connectTimeout = max(1, (int) config('magma.connect_timeout_seconds', 4));
        $timeout = max(2, (int) config('magma.timeout_seconds', 10));

        return Http::withOptions(['verify' => $this->resolveVerifyOption()])
            ->connectTimeout($connectTimeout)
            ->timeout($timeout)
            ->retry([150, 450], 0, function (Throwable $exception): bool {
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException
                        && ($exception->response->serverError() || $exception->response->status() === 429));
            }, throw: false);
    }

    private function resolveVerifyOption(): bool|string
    {
        $configured = trim((string) config('magma.ca_bundle', ''));
        if ($configured !== '' && is_file($configured)) {
            return $configured;
        }

        if (trim((string) ini_get('curl.cainfo')) !== '' || trim((string) ini_get('openssl.cafile')) !== '') {
            return true;
        }

        if (PHP_OS_FAMILY === 'Windows') {
            foreach ([
                'C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt',
                'C:\\Program Files\\Git\\ssl\\certs\\ca-bundle.crt',
                'C:\\laragon\\etc\\ssl\\cacert.pem',
            ] as $candidate) {
                if (is_file($candidate)) {
                    return $candidate;
                }
            }
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalizeLocationAwareness(float $lat, float $lng, string $endpoint, array $data): array
    {
        $volcano = is_array($data['volcano'] ?? null) ? $data['volcano'] : null;
        $volcanoAdvisory = is_array($data['volcano_advisory'] ?? null) ? $data['volcano_advisory'] : null;
        $groundMovement = is_array($data['ground_movement'] ?? null) ? $data['ground_movement'] : null;
        $earthquake = is_array($data['earthquake'] ?? null) ? $data['earthquake'] : null;
        $tsunami = is_array($data['tsunami'] ?? null) ? $data['tsunami'] : null;

        $volcanoNormalized = null;
        if ($volcano !== null) {
            $krbLevel = isset($volcano['indga']) ? (int) $volcano['indga'] : null;
            $volcanoNormalized = [
                'name' => $this->cleanText($volcano['namobj'] ?? null),
                'krb_level' => $krbLevel,
                'krb_label' => match ($krbLevel) {
                    3 => 'KRB III (Sangat Rawan)',
                    2 => 'KRB II (Rawan)',
                    1 => 'KRB I (Berpotensi)',
                    default => 'Kawasan Rawan Gunung Api',
                },
                'remark' => $this->cleanText($volcano['remark'] ?? null),
            ];
        }

        $advisoryNormalized = null;
        if ($volcanoAdvisory !== null) {
            $advisoryNormalized = [
                'name' => $this->cleanText($volcanoAdvisory['namobj'] ?? null),
                'remark' => $this->cleanText($volcanoAdvisory['remark'] ?? null),
                'is_provisional' => true,
            ];
        }

        $groundMovementNormalized = null;
        if ($groundMovement !== null) {
            $groundMovementNormalized = [
                'level' => $this->cleanText($groundMovement['unsur'] ?? null),
                'description' => $this->cleanText($groundMovement['keterangan'] ?? null),
                'area' => $this->cleanText($groundMovement['wilayah'] ?? null),
                'zone' => $this->cleanText($groundMovement['zona'] ?? null),
            ];
        }

        $earthquakeNormalized = null;
        if ($earthquake !== null) {
            $earthquakeNormalized = [
                'class' => $this->cleanText($earthquake['kelas'] ?? null),
                'mmi_description' => $this->cleanText($earthquake['namobj'] ?? null),
                'krb_id' => $this->cleanText($earthquake['krbid'] ?? null),
            ];
        }

        $tsunamiNormalized = null;
        if ($tsunami !== null) {
            $tsunamiNormalized = [
                'level' => $this->cleanText($tsunami['unsur'] ?? $tsunami['kelas'] ?? null),
                'area' => $this->cleanText($tsunami['wilayah'] ?? null),
                'year' => isset($tsunami['tahun']) ? (string) $tsunami['tahun'] : null,
            ];
        }

        $activeZonesCount = ($volcanoNormalized !== null ? 1 : 0)
            + ($groundMovementNormalized !== null ? 1 : 0)
            + ($earthquakeNormalized !== null ? 1 : 0)
            + ($tsunamiNormalized !== null ? 1 : 0);

        $highestRisk = $this->computeHighestLocationRisk(
            $volcanoNormalized,
            $groundMovementNormalized,
            $earthquakeNormalized,
            $tsunamiNormalized
        );

        return [
            'available' => true,
            'source' => 'MAGMA Public Geospatial API · PVMBG',
            'endpoint' => $endpoint,
            'fetched_at' => now()->toIso8601String(),
            'error' => null,
            'coordinates' => ['lat' => round($lat, 5), 'lng' => round($lng, 5)],
            'region' => [
                'provinsi' => $this->cleanText($data['provinsi'] ?? null),
                'kab_kota' => $this->cleanText($data['kab_kota'] ?? null),
            ],
            'hazards' => [
                'volcano' => $volcanoNormalized,
                'volcano_advisory' => $advisoryNormalized,
                'ground_movement' => $groundMovementNormalized,
                'earthquake' => $earthquakeNormalized,
                'tsunami' => $tsunamiNormalized,
            ],
            'risk_summary' => [
                'active_zones_count' => $activeZonesCount,
                'highest_risk' => $highestRisk,
                'has_volcano_krb' => $volcanoNormalized !== null,
                'has_ground_movement' => $groundMovementNormalized !== null,
                'has_earthquake_krb' => $earthquakeNormalized !== null,
                'has_tsunami_krb' => $tsunamiNormalized !== null,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>|null  $volcano
     * @param  array<string, mixed>|null  $groundMovement
     * @param  array<string, mixed>|null  $earthquake
     * @param  array<string, mixed>|null  $tsunami
     */
    private function computeHighestLocationRisk(
        ?array $volcano,
        ?array $groundMovement,
        ?array $earthquake,
        ?array $tsunami,
    ): string {
        $score = 0;

        if ($volcano !== null) {
            $krb = (int) ($volcano['krb_level'] ?? 1);
            $score = max($score, $krb >= 3 ? 3 : ($krb === 2 ? 2 : 1));
        }

        if ($groundMovement !== null) {
            $lvl = strtolower((string) ($groundMovement['level'] ?? ''));
            $score = max($score, str_contains($lvl, 'tinggi') ? 3 : (str_contains($lvl, 'menengah') ? 2 : 1));
        }

        if ($earthquake !== null) {
            $cls = strtolower((string) ($earthquake['class'] ?? ''));
            $score = max($score, str_contains($cls, 'tinggi') ? 3 : (str_contains($cls, 'menengah') ? 2 : 1));
        }

        if ($tsunami !== null) {
            $lvl = strtolower((string) ($tsunami['level'] ?? ''));
            $score = max($score, str_contains($lvl, 'tinggi') ? 3 : (str_contains($lvl, 'menengah') ? 2 : 2));
        }

        return match ($score) {
            3 => 'tinggi',
            2 => 'menengah',
            1 => 'rendah',
            default => 'tidak_terpetakan',
        };
    }

    /**
     * @return array{title: string, updated: ?string, entries: list<array<string, mixed>>}|null
     */
    private function parseAtomFeed(string $xmlBody): ?array
    {
        $previous = libxml_use_internal_errors(true);
        $xml = simplexml_load_string($xmlBody);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        if (! $xml instanceof SimpleXMLElement) {
            return null;
        }

        $entries = [];
        foreach ($xml->entry as $entryNode) {
            $urn = trim((string) $entryNode->id);
            $title = trim((string) $entryNode->title);
            $updated = trim((string) $entryNode->updated);
            $summary = trim((string) $entryNode->summary);
            $href = isset($entryNode->link['href']) ? trim((string) $entryNode->link['href']) : '';

            $type = 'ven';
            $identifier = $urn;
            if (preg_match('/^urn:magma:(ven|vona):(.+)$/i', $urn, $matches) === 1) {
                $type = strtolower($matches[1]);
                $identifier = $matches[2];
            } elseif (preg_match('#/cap/(ven|vona)/([^/?]+)#i', $href, $matches) === 1) {
                $type = strtolower($matches[1]);
                $identifier = $matches[2];
            }

            $parts = preg_split('/\s*[—–-]\s*/u', $title, 3) ?: [];
            $volcanoName = trim($parts[0] ?? $title);
            $eventLabel = trim($parts[1] ?? ($type === 'vona' ? 'Volcanic Ash' : 'Volcanic Eruption'));
            $statusBadgeText = trim($parts[2] ?? '');

            $aviationColor = null;
            $levelNumber = null;
            $alertLevel = null;

            if ($type === 'vona') {
                $upper = strtoupper($statusBadgeText);
                if (in_array($upper, ['RED', 'ORANGE', 'YELLOW', 'GREEN'], true)) {
                    $aviationColor = $upper;
                }
            } else {
                $alertLevel = $statusBadgeText !== '' ? $statusBadgeText : null;
                $parsedLevel = $this->parseAlertLevel($statusBadgeText);
                $levelNumber = $parsedLevel?->value;
            }

            $entries[] = [
                'urn' => $urn,
                'type' => $type,
                'identifier' => $identifier,
                'title' => $title,
                'volcano_name' => $volcanoName,
                'event' => $eventLabel,
                'status_text' => $statusBadgeText,
                'alert_level' => $alertLevel,
                'level_number' => $levelNumber,
                'aviation_color_code' => $aviationColor,
                'updated_at' => $this->normalizeIsoDate($updated),
                'summary' => $summary,
                'detail_url' => $href !== '' ? $href : ($this->baseUrl()."/api/public/cap/{$type}/".rawurlencode($identifier)),
            ];
        }

        return [
            'title' => trim((string) $xml->title),
            'updated' => $this->normalizeIsoDate(trim((string) $xml->updated)),
            'entries' => $entries,
        ];
    }

    /**
     * Fetch uncached CAP XML detail documents concurrently using Http::pool().
     *
     * @param  list<array<string, mixed>>  $entries
     * @return array<string, array<string, mixed>>
     */
    private function fetchCapDetailsConcurrently(array $entries, int $enrichLimit): array
    {
        if ($enrichLimit <= 0 || $entries === []) {
            return [];
        }

        $selected = $this->selectEntriesToEnrich($entries, $enrichLimit);
        $resolved = [];
        $toFetch = [];

        foreach ($selected as $entry) {
            $type = (string) $entry['type'];
            $identifier = (string) $entry['identifier'];
            $key = "{$type}:{$identifier}";
            $cacheKey = "magma:public:cap:detail:{$type}:{$identifier}";

            /** @var array<string, mixed>|null $cached */
            $cached = Cache::get($cacheKey);
            if (is_array($cached)) {
                $resolved[$key] = $cached;
            } else {
                $toFetch[$key] = [
                    'type' => $type,
                    'identifier' => $identifier,
                    'cache_key' => $cacheKey,
                    'url' => (string) $entry['detail_url'],
                ];
            }
        }

        if ($toFetch === []) {
            return $resolved;
        }

        $connectTimeout = max(1, (int) config('magma.connect_timeout_seconds', 4));
        $timeout = max(2, (int) config('magma.timeout_seconds', 10));
        $verifyOption = $this->resolveVerifyOption();

        try {
            $responses = Http::pool(function (Pool $pool) use ($toFetch, $connectTimeout, $timeout, $verifyOption): array {
                $requests = [];
                foreach ($toFetch as $key => $item) {
                    $requests[] = $pool->as($key)
                        ->withOptions(['verify' => $verifyOption])
                        ->connectTimeout($connectTimeout)
                        ->timeout($timeout)
                        ->withHeaders(['Accept' => 'application/xml, text/xml'])
                        ->get($item['url']);
                }

                return $requests;
            });

            foreach ($toFetch as $key => $item) {
                $response = $responses[$key] ?? null;
                if (! $response instanceof Response || ! $response->successful()) {
                    continue;
                }

                $parsed = $this->parseCapAlertXml($response->body(), $item['type']);
                if ($parsed !== null) {
                    Cache::put($item['cache_key'], $parsed, self::CAP_DETAIL_CACHE_TTL_SECONDS);
                    $resolved[$key] = $parsed;
                }
            }
        } catch (Throwable $exception) {
            Log::warning('MAGMA Public CAP detail pool failed.', [
                'count' => count($toFetch),
                'error' => $exception->getMessage(),
            ]);
        }

        return $resolved;
    }

    /**
     * Prioritize enriching the latest VEN and VONA per distinct volcano first, then fill up to $enrichLimit.
     *
     * @param  list<array<string, mixed>>  $entries
     * @return list<array<string, mixed>>
     */
    private function selectEntriesToEnrich(array $entries, int $enrichLimit): array
    {
        $picked = [];
        $pickedKeys = [];
        $seenVolcanoType = [];

        foreach ($entries as $entry) {
            if (count($picked) >= $enrichLimit) {
                break;
            }
            $vtKey = strtolower((string) $entry['volcano_name']).':'.$entry['type'];
            $idKey = $entry['type'].':'.$entry['identifier'];
            if (! isset($seenVolcanoType[$vtKey]) && ! isset($pickedKeys[$idKey])) {
                $seenVolcanoType[$vtKey] = true;
                $pickedKeys[$idKey] = true;
                $picked[] = $entry;
            }
        }

        foreach ($entries as $entry) {
            if (count($picked) >= $enrichLimit) {
                break;
            }
            $idKey = $entry['type'].':'.$entry['identifier'];
            if (! isset($pickedKeys[$idKey])) {
                $pickedKeys[$idKey] = true;
                $picked[] = $entry;
            }
        }

        return $picked;
    }

    /**
     * Parse CAP v1.2 XML (<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">).
     *
     * @return array<string, mixed>|null
     */
    public function parseCapAlertXml(string $xmlBody, string $type): ?array
    {
        $previous = libxml_use_internal_errors(true);
        $xml = simplexml_load_string($xmlBody);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        if (! $xml instanceof SimpleXMLElement) {
            return null;
        }

        $info = $xml->info;
        if (! $info instanceof SimpleXMLElement) {
            return null;
        }

        $params = [];
        foreach ($info->parameter as $paramNode) {
            $name = trim((string) $paramNode->valueName);
            $val = trim((string) $paramNode->value);
            if ($name !== '') {
                $params[$name] = $val;
            }
        }

        $areaDesc = null;
        $smithsonianId = null;
        $lat = null;
        $lng = null;
        $circleRadiusKm = null;
        $polygons = [];

        if ($info->area instanceof SimpleXMLElement) {
            $areaDesc = $this->cleanText((string) $info->area->areaDesc);

            foreach ($info->area->geocode as $geoNode) {
                if (strtolower(trim((string) $geoNode->valueName)) === 'smithsonian') {
                    $smithsonianId = trim((string) $geoNode->value);
                }
            }

            $circleRaw = trim((string) $info->area->circle);
            if ($circleRaw !== '' && preg_match('/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s+(\d+(?:\.\d+)?))?/', $circleRaw, $m) === 1) {
                $lat = (float) $m[1];
                $lng = (float) $m[2];
                $circleRadiusKm = isset($m[3]) ? (float) $m[3] : null;
            }

            foreach ($info->area->polygon as $polyNode) {
                $coords = $this->parseCapPolygon((string) $polyNode);
                if ($coords !== []) {
                    $polygons[] = $coords;
                }
            }

            if (($lat === null || $lng === null) && $polygons !== []) {
                [$lat, $lng] = $this->polygonCentroid($polygons[0]);
            }
        }

        $instructionRaw = trim((string) $info->instruction);
        $instructions = [];
        if ($instructionRaw !== '') {
            $lines = preg_split('/\r?\n+/', $instructionRaw) ?: [];
            foreach ($lines as $line) {
                $clean = trim(preg_replace('/^\d+\.\s*/', '', trim($line)) ?? '');
                if ($clean !== '') {
                    $instructions[] = $clean;
                }
            }
        }

        $headline = trim((string) $info->headline);
        $parts = preg_split('/\s*[—–-]\s*/u', $headline, 3) ?: [];
        $volcanoName = trim($parts[0] ?? '');
        if ($volcanoName === '' && $areaDesc !== null) {
            $volcanoName = trim(explode('(', $areaDesc)[0]);
        }

        $alertLevel = $params['alert_level'] ?? null;
        $parsedLevel = $this->parseAlertLevel($alertLevel);

        return [
            'identifier' => trim((string) $xml->identifier),
            'type' => $type,
            'sent' => $this->normalizeIsoDate(trim((string) $xml->sent)),
            'effective' => $this->normalizeIsoDate(trim((string) $info->effective)),
            'expires' => $this->normalizeIsoDate(trim((string) $info->expires)),
            'event' => trim((string) $info->event),
            'urgency' => trim((string) $info->urgency),
            'severity' => trim((string) $info->severity),
            'certainty' => trim((string) $info->certainty),
            'sender_name' => trim((string) $info->senderName),
            'headline' => $headline,
            'volcano_name' => $volcanoName,
            'area_desc' => $areaDesc,
            'description' => trim((string) $info->description),
            'instructions' => $instructions,
            'web' => trim((string) $info->web) ?: null,
            'alert_level' => $alertLevel,
            'level_number' => $parsedLevel?->value,
            'notice_number' => $params['notice_number'] ?? null,
            'aviation_color_code' => isset($params['aviation_color_code']) ? strtoupper($params['aviation_color_code']) : null,
            'previous_color_code' => isset($params['previous_color_code']) ? strtoupper($params['previous_color_code']) : null,
            'ash_height_m' => isset($params['ash_height_m']) && is_numeric($params['ash_height_m']) ? (int) $params['ash_height_m'] : null,
            'ash_color' => $params['ash_color'] ?? null,
            'ash_direction' => $params['ash_direction'] ?? null,
            'ash_intensity' => $params['ash_intensity'] ?? null,
            'amplitude_mm' => isset($params['amplitude_mm']) && is_numeric($params['amplitude_mm']) ? (float) $params['amplitude_mm'] : null,
            'duration_s' => isset($params['duration_s']) && is_numeric($params['duration_s']) ? (float) $params['duration_s'] : null,
            'smithsonian_id' => $smithsonianId,
            'lat' => $lat !== null ? round($lat, 6) : null,
            'lng' => $lng !== null ? round($lng, 6) : null,
            'circle_radius_km' => $circleRadiusKm,
            'polygons' => $polygons,
        ];
    }

    /**
     * Build dashboard visualization aggregates from live CAP entries.
     *
     * @param  list<array<string, mixed>>  $entries
     * @return array<string, mixed>
     */
    private function buildCapAnalytics(array $entries): array
    {
        $venCount = 0;
        $vonaCount = 0;
        $aviationByAlert = ['RED' => 0, 'ORANGE' => 0, 'YELLOW' => 0, 'GREEN' => 0];
        $volcanoMap = [];
        $ashDirectionCounts = [
            'Utara' => 0,
            'Timur Laut' => 0,
            'Timur' => 0,
            'Tenggara' => 0,
            'Selatan' => 0,
            'Barat Daya' => 0,
            'Barat' => 0,
            'Barat Laut' => 0,
        ];
        $eruptionTelemetry = [];
        $mapPolygons = [];
        $seenPolygonVolcanoes = [];

        foreach ($entries as $entry) {
            $type = (string) $entry['type'];
            $volcanoName = (string) $entry['volcano_name'];
            $volcanoKey = strtolower($volcanoName);
            /** @var array<string, mixed>|null $detail */
            $detail = is_array($entry['detail'] ?? null) ? $entry['detail'] : null;

            if ($type === 'ven') {
                $venCount++;
            } else {
                $vonaCount++;
            }

            $aviationColor = $detail['aviation_color_code'] ?? $entry['aviation_color_code'] ?? null;
            if (is_string($aviationColor) && isset($aviationByAlert[$aviationColor])) {
                $aviationByAlert[$aviationColor]++;
            }

            if (! isset($volcanoMap[$volcanoKey])) {
                $volcanoMap[$volcanoKey] = [
                    'volcano_name' => $volcanoName,
                    'area_desc' => $detail['area_desc'] ?? null,
                    'smithsonian_id' => $detail['smithsonian_id'] ?? null,
                    'lat' => $detail['lat'] ?? null,
                    'lng' => $detail['lng'] ?? null,
                    'ven_count' => 0,
                    'vona_count' => 0,
                    'total_alerts' => 0,
                    'latest_level_number' => $detail['level_number'] ?? $entry['level_number'] ?? null,
                    'latest_alert_level' => $detail['alert_level'] ?? $entry['alert_level'] ?? null,
                    'latest_aviation_color' => $aviationColor,
                    'max_ash_height_m' => null,
                    'max_amplitude_mm' => null,
                    'latest_updated_at' => $entry['updated_at'],
                ];
            }

            $volcanoMap[$volcanoKey]['total_alerts']++;
            if ($type === 'ven') {
                $volcanoMap[$volcanoKey]['ven_count']++;
            } else {
                $volcanoMap[$volcanoKey]['vona_count']++;
            }

            if ($volcanoMap[$volcanoKey]['latest_aviation_color'] === null && $aviationColor !== null) {
                $volcanoMap[$volcanoKey]['latest_aviation_color'] = $aviationColor;
            }
            if ($volcanoMap[$volcanoKey]['latest_level_number'] === null && ($detail['level_number'] ?? $entry['level_number'] ?? null) !== null) {
                $volcanoMap[$volcanoKey]['latest_level_number'] = $detail['level_number'] ?? $entry['level_number'];
                $volcanoMap[$volcanoKey]['latest_alert_level'] = $detail['alert_level'] ?? $entry['alert_level'];
            }

            if ($detail !== null) {
                if ($volcanoMap[$volcanoKey]['area_desc'] === null && ! empty($detail['area_desc'])) {
                    $volcanoMap[$volcanoKey]['area_desc'] = $detail['area_desc'];
                }
                if ($volcanoMap[$volcanoKey]['lat'] === null && $detail['lat'] !== null) {
                    $volcanoMap[$volcanoKey]['lat'] = $detail['lat'];
                    $volcanoMap[$volcanoKey]['lng'] = $detail['lng'];
                }
                if ($detail['ash_height_m'] !== null) {
                    $currentMax = $volcanoMap[$volcanoKey]['max_ash_height_m'] ?? 0;
                    $volcanoMap[$volcanoKey]['max_ash_height_m'] = max($currentMax, (int) $detail['ash_height_m']);
                }
                if ($detail['amplitude_mm'] !== null) {
                    $currentAmp = $volcanoMap[$volcanoKey]['max_amplitude_mm'] ?? 0.0;
                    $volcanoMap[$volcanoKey]['max_amplitude_mm'] = max($currentAmp, (float) $detail['amplitude_mm']);
                }

                if (! empty($detail['ash_direction'])) {
                    $dirParts = preg_split('/[,\/&]+/', (string) $detail['ash_direction']) ?: [];
                    foreach ($dirParts as $rawDir) {
                        $normalizedDir = $this->normalizeDirection(trim($rawDir));
                        if ($normalizedDir !== null && isset($ashDirectionCounts[$normalizedDir])) {
                            $ashDirectionCounts[$normalizedDir]++;
                        }
                    }
                }

                if ($detail['ash_height_m'] !== null || $detail['amplitude_mm'] !== null || $detail['duration_s'] !== null) {
                    $eruptionTelemetry[] = [
                        'identifier' => $entry['identifier'],
                        'type' => $type,
                        'volcano_name' => $volcanoName,
                        'sent' => $detail['sent'] ?? $entry['updated_at'],
                        'ash_height_m' => $detail['ash_height_m'],
                        'ash_color' => $detail['ash_color'],
                        'ash_direction' => $detail['ash_direction'],
                        'ash_intensity' => $detail['ash_intensity'],
                        'amplitude_mm' => $detail['amplitude_mm'],
                        'duration_s' => $detail['duration_s'],
                        'aviation_color_code' => $detail['aviation_color_code'],
                        'alert_level' => $detail['alert_level'],
                        'level_number' => $detail['level_number'],
                    ];
                }

                if (! empty($detail['polygons']) && ! isset($seenPolygonVolcanoes[$volcanoKey])) {
                    $seenPolygonVolcanoes[$volcanoKey] = true;
                    $mapPolygons[] = [
                        'identifier' => $entry['identifier'],
                        'volcano_name' => $volcanoName,
                        'area_desc' => $detail['area_desc'],
                        'alert_level' => $detail['alert_level'],
                        'level_number' => $detail['level_number'] ?? 2,
                        'polygons' => $detail['polygons'],
                    ];
                }
            }
        }

        $volcanoActivity = array_values($volcanoMap);
        usort($volcanoActivity, fn (array $a, array $b): int => $b['total_alerts'] <=> $a['total_alerts']);

        $aviationByVolcano = ['RED' => 0, 'ORANGE' => 0, 'YELLOW' => 0, 'GREEN' => 0];
        foreach ($volcanoActivity as $item) {
            $color = $item['latest_aviation_color'];
            if (is_string($color) && isset($aviationByVolcano[$color])) {
                $aviationByVolcano[$color]++;
            }
        }

        return [
            'totals' => [
                'total_entries' => count($entries),
                'ven_count' => $venCount,
                'vona_count' => $vonaCount,
                'unique_volcanoes_count' => count($volcanoActivity),
            ],
            'aviation_by_alert' => $aviationByAlert,
            'aviation_by_volcano' => $aviationByVolcano,
            'volcano_activity' => array_slice($volcanoActivity, 0, 12),
            'ash_direction_counts' => $ashDirectionCounts,
            'eruption_telemetry' => array_slice($eruptionTelemetry, 0, 10),
            'map_polygons' => $mapPolygons,
        ];
    }

    /**
     * @return list<array{0: float, 1: float}>
     */
    private function parseCapPolygon(string $raw): array
    {
        $coords = [];
        $pairs = preg_split('/\s+/', trim($raw)) ?: [];
        foreach ($pairs as $pair) {
            $parts = explode(',', $pair);
            if (count($parts) === 2 && is_numeric($parts[0]) && is_numeric($parts[1])) {
                $coords[] = [round((float) $parts[0], 6), round((float) $parts[1], 6)];
            }
        }

        return count($coords) >= 3 ? $coords : [];
    }

    /**
     * @param  list<array{0: float, 1: float}>  $ring
     * @return array{0: float, 1: float}
     */
    private function polygonCentroid(array $ring): array
    {
        $count = count($ring);
        if ($count === 0) {
            return [0.0, 0.0];
        }

        $latSum = 0.0;
        $lngSum = 0.0;
        foreach ($ring as $point) {
            $latSum += $point[0];
            $lngSum += $point[1];
        }

        return [$latSum / $count, $lngSum / $count];
    }

    private function normalizeDirection(string $direction): ?string
    {
        $lower = strtolower(trim($direction));

        return match (true) {
            str_contains($lower, 'timur laut') || $lower === 'northeast' || $lower === 'ne' => 'Timur Laut',
            str_contains($lower, 'barat laut') || $lower === 'northwest' || $lower === 'nw' => 'Barat Laut',
            str_contains($lower, 'barat daya') || $lower === 'southwest' || $lower === 'sw' => 'Barat Daya',
            str_contains($lower, 'tenggara') || $lower === 'southeast' || $lower === 'se' => 'Tenggara',
            str_contains($lower, 'utara') || $lower === 'north' || $lower === 'n' => 'Utara',
            str_contains($lower, 'timur') || $lower === 'east' || $lower === 'e' => 'Timur',
            str_contains($lower, 'selatan') || $lower === 'south' || $lower === 's' => 'Selatan',
            str_contains($lower, 'barat') || $lower === 'west' || $lower === 'w' => 'Barat',
            default => null,
        };
    }

    private function normalizeIsoDate(?string $value): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }

        try {
            return Carbon::parse($value)->toIso8601String();
        } catch (Throwable) {
            return $value;
        }
    }

    private function cleanText(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $cleaned = trim(preg_replace('/\s+/', ' ', $value) ?? '');
        if ($cleaned === '') {
            return null;
        }

        // Clean duplicated words occasionally present in PVMBG GIS attributes
        $cleaned = preg_replace('/\b(sering terjadi)\s+\1\b/i', '$1', $cleaned) ?? $cleaned;

        // PVMBG Shapefile DBF columns truncate at 254 chars with a trailing '*'
        if (str_ends_with($cleaned, '*')) {
            $withoutStar = rtrim(substr($cleaned, 0, -1));
            $lastPeriod = strrpos($withoutStar, '.');
            if ($lastPeriod !== false && $lastPeriod >= 20) {
                $cleaned = trim(substr($withoutStar, 0, $lastPeriod + 1));
            } else {
                $cleaned = preg_replace('/\s+\S*$/', '', $withoutStar) ?? $withoutStar;
                $cleaned = rtrim($cleaned, ',;: ').'.';
            }
        }

        return $cleaned !== '' ? $cleaned : null;
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyLocationPayload(
        float $lat,
        float $lng,
        string $endpoint,
        string $reason,
        string $message,
    ): array {
        return [
            'available' => false,
            'source' => 'MAGMA Public Geospatial API · PVMBG',
            'endpoint' => $endpoint,
            'fetched_at' => now()->toIso8601String(),
            'error' => $message,
            'reason' => $reason,
            'coordinates' => ['lat' => round($lat, 5), 'lng' => round($lng, 5)],
            'region' => ['provinsi' => null, 'kab_kota' => null],
            'hazards' => [
                'volcano' => null,
                'volcano_advisory' => null,
                'ground_movement' => null,
                'earthquake' => null,
                'tsunami' => null,
            ],
            'risk_summary' => [
                'active_zones_count' => 0,
                'highest_risk' => 'tidak_terpetakan',
                'has_volcano_krb' => false,
                'has_ground_movement' => false,
                'has_earthquake_krb' => false,
                'has_tsunami_krb' => false,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyCapFeedPayload(string $endpoint, string $reason, string $message): array
    {
        return [
            'available' => false,
            'source' => 'MAGMA Public CAP v1.2 API · PVMBG',
            'endpoint' => $endpoint,
            'feed_title' => 'MAGMA Indonesia — Volcano Alerts (CAP)',
            'feed_updated_at' => null,
            'fetched_at' => now()->toIso8601String(),
            'error' => $message,
            'reason' => $reason,
            'analytics' => [
                'totals' => [
                    'total_entries' => 0,
                    'ven_count' => 0,
                    'vona_count' => 0,
                    'unique_volcanoes_count' => 0,
                ],
                'aviation_by_alert' => ['RED' => 0, 'ORANGE' => 0, 'YELLOW' => 0, 'GREEN' => 0],
                'aviation_by_volcano' => ['RED' => 0, 'ORANGE' => 0, 'YELLOW' => 0, 'GREEN' => 0],
                'volcano_activity' => [],
                'ash_direction_counts' => [
                    'Utara' => 0,
                    'Timur Laut' => 0,
                    'Timur' => 0,
                    'Tenggara' => 0,
                    'Selatan' => 0,
                    'Barat Daya' => 0,
                    'Barat' => 0,
                    'Barat Laut' => 0,
                ],
                'eruption_telemetry' => [],
                'map_polygons' => [],
            ],
            'alerts' => [],
        ];
    }
}
