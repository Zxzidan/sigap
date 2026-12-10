<?php

declare(strict_types=1);

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class MagmaPrivateApiService
{
    private const string TOKEN_CACHE_KEY = 'magma:v2:bearer_token';

    private const string LOGIN_COOLDOWN_KEY = 'magma:v2:login_cooldown';

    private const string LOGIN_LOCK_KEY = 'magma:v2:login_lock';

    private const int VOLCANO_LIST_TTL_SECONDS = 900;

    private const int VOLCANO_VAR_TTL_SECONDS = 900;

    private const int EARTHQUAKE_TTL_SECONDS = 300;

    private const int GROUND_MOVEMENT_TTL_SECONDS = 600;

    private const int DASHBOARD_TTL_SECONDS = 600;

    private const int PRESS_RELEASE_TTL_SECONDS = 900;

    public function baseUrl(): string
    {
        return rtrim((string) config('magma.base_url', ''), '/');
    }

    public function isConfigured(): bool
    {
        if ($this->baseUrl() === '') {
            return false;
        }

        $hasStaticToken = trim((string) config('magma.api_key', '')) !== '';
        $hasCredentials = trim((string) config('magma.app_id', '')) !== ''
            && trim((string) config('magma.secret_key', '')) !== '';

        return $hasStaticToken || $hasCredentials;
    }

    /**
     * Resolve reusable Bearer token without exceeding the 1-login-per-hour limit.
     * Priority: configured MAGMA_API_KEY -> cached token -> locked one-time stakeholder login.
     */
    public function resolveToken(): ?string
    {
        $configuredToken = trim((string) config('magma.api_key', ''));
        if ($configuredToken !== '') {
            return $configuredToken;
        }

        /** @var string|null $cachedToken */
        $cachedToken = Cache::get(self::TOKEN_CACHE_KEY);
        if (is_string($cachedToken) && $cachedToken !== '') {
            return $cachedToken;
        }

        $appId = trim((string) config('magma.app_id', ''));
        $secretKey = trim((string) config('magma.secret_key', ''));
        if ($this->baseUrl() === '' || $appId === '' || $secretKey === '') {
            return null;
        }

        if (Cache::has(self::LOGIN_COOLDOWN_KEY)) {
            Log::warning('MAGMA v2 login skipped due to 1-hour login cooldown.');

            return null;
        }

        $lock = Cache::lock(self::LOGIN_LOCK_KEY, 15);
        if (! $lock->get()) {
            $retryCached = Cache::get(self::TOKEN_CACHE_KEY);

            return is_string($retryCached) && $retryCached !== '' ? $retryCached : null;
        }

        try {
            $cachedAfterLock = Cache::get(self::TOKEN_CACHE_KEY);
            if (is_string($cachedAfterLock) && $cachedAfterLock !== '') {
                return $cachedAfterLock;
            }

            // Enforce 1 login per hour cooldown BEFORE hitting upstream
            Cache::put(self::LOGIN_COOLDOWN_KEY, true, 3600);

            $response = Http::withOptions(['verify' => $this->resolveVerifyOption()])
                ->connectTimeout(max(1, (int) config('magma.connect_timeout_seconds', 4)))
                ->timeout(max(2, (int) config('magma.timeout_seconds', 10)))
                ->acceptJson()
                ->post($this->baseUrl().'/api/login/stakeholder?'.http_build_query([
                    'app_id' => $appId,
                    'secret_key' => $secretKey,
                ]));

            if (! $response->successful()) {
                Log::warning('MAGMA v2 stakeholder login failed.', [
                    'status' => $response->status(),
                ]);

                return null;
            }

            /** @var array<string, mixed> $json */
            $json = $response->json() ?? [];
            $token = is_string($json['token'] ?? null) ? trim($json['token']) : '';
            if ($token === '') {
                return null;
            }

            $ttlSeconds = 86400;
            if (is_string($json['expired_at'] ?? null)) {
                try {
                    $expiresAt = Carbon::parse($json['expired_at'], 'UTC')->addDay();
                    $diff = (int) now()->diffInSeconds($expiresAt, false);
                    if ($diff > 60) {
                        $ttlSeconds = min($diff, 30 * 86400);
                    }
                } catch (Throwable) {
                    // Keep default 24h cache TTL
                }
            }

            Cache::put(self::TOKEN_CACHE_KEY, $token, $ttlSeconds);

            return $token;
        } catch (Throwable $exception) {
            Log::warning('MAGMA v2 stakeholder login exception.', [
                'error' => $exception->getMessage(),
            ]);

            return null;
        } finally {
            $lock->release();
        }
    }

    /**
     * GET /api/v2/volcano/list — Master list of active Indonesian volcanoes.
     *
     * @return list<array<string, mixed>>
     */
    public function volcanoList(): array
    {
        if (! $this->isConfigured()) {
            return [];
        }

        /** @var list<array<string, mixed>>|null $cached */
        $cached = Cache::get('magma:v2:volcano:list');
        if (is_array($cached)) {
            return $cached;
        }

        $json = $this->getJson('/api/v2/volcano/list');
        if (! is_array($json)) {
            return [];
        }

        $items = array_values(array_filter($json, 'is_array'));
        if ($items !== []) {
            Cache::put('magma:v2:volcano:list', $items, self::VOLCANO_LIST_TTL_SECONDS);
        }

        return $items;
    }

    /**
     * GET /api/v2/volcano/var — Latest periodic Volcano Activity Report (VAR) per volcano.
     *
     * @return list<array<string, mixed>>
     */
    public function volcanoVarList(): array
    {
        if (! $this->isConfigured()) {
            return [];
        }

        /** @var list<array<string, mixed>>|null $cached */
        $cached = Cache::get('magma:v2:volcano:var');
        if (is_array($cached)) {
            return $cached;
        }

        $json = $this->getJson('/api/v2/volcano/var');
        if (! is_array($json)) {
            return [];
        }

        $items = array_values(array_filter($json, 'is_array'));
        if ($items !== []) {
            Cache::put('magma:v2:volcano:var', $items, self::VOLCANO_VAR_TTL_SECONDS);
        }

        return $items;
    }

    /**
     * GET /api/v2/earthquake-tsunami — Latest PVMBG geological earthquake/tsunami studies.
     *
     * @return list<array<string, mixed>>
     */
    public function earthquakes(int $limit = 15): array
    {
        $limit = max(1, min(30, $limit));
        if (! $this->isConfigured()) {
            return [];
        }

        $cacheKey = "magma:v2:earthquakes:{$limit}";
        /** @var list<array<string, mixed>>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $json = $this->getJson('/api/v2/earthquake-tsunami', ['page' => 1, 'limit' => $limit]);
        $raw = is_array($json['data'] ?? null) ? $json['data'] : (is_array($json) ? $json : []);
        $items = array_slice(array_values(array_filter($raw, 'is_array')), 0, $limit);

        if ($items !== []) {
            Cache::put($cacheKey, $items, self::EARTHQUAKE_TTL_SECONDS);
        }

        return $items;
    }

    /**
     * GET /api/v2/ground-movement — Latest PVMBG landslide / ground movement field responses.
     *
     * @return list<array<string, mixed>>
     */
    public function groundMovements(int $limit = 10): array
    {
        $limit = max(1, min(30, $limit));
        if (! $this->isConfigured()) {
            return [];
        }

        $cacheKey = "magma:v2:ground-movements:{$limit}";
        /** @var list<array<string, mixed>>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $json = $this->getJson('/api/v2/ground-movement', ['page' => 1, 'limit' => $limit]);
        $raw = is_array($json['data'] ?? null) ? $json['data'] : [];
        $normalized = [];

        foreach (array_slice($raw, 0, $limit) as $item) {
            if (! is_array($item) || empty($item['id'])) {
                continue;
            }
            $normalized[] = [
                'id' => (string) $item['id'],
                'title' => $this->cleanHtmlText($item['judul'] ?? null) ?? 'Tanggapan Gerakan Tanah',
                'reporter' => $this->cleanHtmlText($item['pelapor'] ?? null),
                'occurred_at' => $this->normalizeDate($item['iso_datetime'] ?? $item['local_datetime'] ?? null),
                'lat' => isset($item['latitude']) && is_numeric($item['latitude']) ? (float) $item['latitude'] : null,
                'lng' => isset($item['longitude']) && is_numeric($item['longitude']) ? (float) $item['longitude'] : null,
                'province' => $this->cleanHtmlText($item['provinsi'] ?? null),
                'regency' => $this->cleanHtmlText($item['kabupaten_kota'] ?? null),
                'district' => $this->cleanHtmlText($item['kecamatan'] ?? null),
                'village' => $this->cleanHtmlText($item['kelurahan'] ?? null),
                'description' => $this->cleanHtmlText($item['deskripsi'] ?? null),
                'vulnerability' => $this->cleanHtmlText($item['kerentanan'] ?? null),
                'recommendation' => $this->cleanHtmlText($item['rekomendasi'] ?? null),
                'share_url' => is_string($item['share']['url'] ?? null) ? $item['share']['url'] : null,
            ];
        }

        if ($normalized !== []) {
            Cache::put($cacheKey, $normalized, self::GROUND_MOVEMENT_TTL_SECONDS);
        }

        return $normalized;
    }

    /**
     * GET /api/v2/press-release — Official PVMBG press releases (Laporan Khusus).
     *
     * @return list<array<string, mixed>>
     */
    public function pressReleases(int $limit = 6): array
    {
        $limit = max(1, min(20, $limit));
        if (! $this->isConfigured()) {
            return [];
        }

        $cacheKey = "magma:v2:press-releases:{$limit}";
        /** @var list<array<string, mixed>>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $json = $this->getJson('/api/v2/press-release', ['page' => 1, 'limit' => $limit]);
        $raw = is_array($json['data'] ?? null) ? $json['data'] : [];
        $normalized = [];

        foreach (array_slice($raw, 0, $limit) as $item) {
            if (! is_array($item) || empty($item['id'])) {
                continue;
            }
            $normalized[] = [
                'id' => (string) $item['id'],
                'title' => $this->cleanHtmlText($item['title'] ?? null) ?? 'Laporan Khusus PVMBG',
                'route' => is_string($item['route'] ?? null) ? $item['route'] : null,
                'letter_number' => is_string($item['letter_number'] ?? null) ? $item['letter_number'] : null,
                'date' => $this->normalizeDate($item['date'] ?? null),
                'author' => is_string($item['author'] ?? null) ? $item['author'] : null,
                'volcano_name' => is_string($item['volcano']['name'] ?? null) ? $item['volcano']['name'] : null,
                'detail_url' => is_string($item['detail_url'] ?? null) ? $item['detail_url'] : null,
            ];
        }

        if ($normalized !== []) {
            Cache::put($cacheKey, $normalized, self::PRESS_RELEASE_TTL_SECONDS);
        }

        return $normalized;
    }

    /**
     * Combined cached dashboard summary from PVMBG Private API v2:
     * - /api/v2/geohazard-dashboard/gunung-api
     * - /api/v2/geohazard-dashboard/rektek
     * - /api/v2/geohazard-dashboard/statistics?period={period}
     * - /api/v2/ground-movement
     * - /api/v2/press-release
     *
     * @return array<string, mixed>
     */
    public function dashboardSummary(int $period = 7): array
    {
        $period = max(1, min(30, $period));

        if (! $this->isConfigured()) {
            return [
                'available' => false,
                'source' => 'MAGMA Private API v2 · PVMBG',
                'fetched_at' => now()->toIso8601String(),
                'period_days' => $period,
                'volcano_levels' => [],
                'statistics' => ['var' => 0, 'ven' => 0, 'vona' => 0],
                'rektek' => [],
                'ground_movements' => [],
                'press_releases' => [],
            ];
        }

        $cacheKey = "magma:v2:dashboard-summary:{$period}";
        /** @var array<string, mixed>|null $cached */
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        $gunungApi = $this->getJson('/api/v2/geohazard-dashboard/gunung-api') ?? [];
        $rektek = $this->getJson('/api/v2/geohazard-dashboard/rektek') ?? [];
        $statistics = $this->getJson('/api/v2/geohazard-dashboard/statistics', ['period' => $period]) ?? [];
        $groundMovements = $this->groundMovements(8);
        $pressReleases = $this->pressReleases(6);

        $volcanoLevels = [];
        $latestLevels = is_array($gunungApi['latest'] ?? null) ? $gunungApi['latest'] : [];
        foreach ($latestLevels as $row) {
            if (! is_array($row)) {
                continue;
            }
            $volcanoLevels[] = [
                'level' => (int) ($row['level'] ?? 1),
                'status' => (string) ($row['status'] ?? ''),
                'count' => (int) ($row['jumlah'] ?? 0),
                'volcanoes' => is_array($row['daftar_gunungapi'] ?? null)
                    ? array_values(array_filter($row['daftar_gunungapi'], 'is_string'))
                    : [],
            ];
        }

        $normalizedRektek = [];
        foreach (['lapsus' => 'Laporan Khusus', 'gerakan-tanah' => 'Gerakan Tanah', 'analisis-geologi' => 'Kajian Gempabumi'] as $key => $label) {
            if (is_array($rektek[$key] ?? null)) {
                $normalizedRektek[] = [
                    'domain' => $key,
                    'label' => $label,
                    'date' => $this->normalizeDate($rektek[$key]['date'] ?? null),
                    'title' => $this->cleanHtmlText($rektek[$key]['context'] ?? null) ?? $label,
                    'url' => is_string($rektek[$key]['url'] ?? null) ? $rektek[$key]['url'] : null,
                ];
            }
        }

        $available = $volcanoLevels !== [] || $normalizedRektek !== [] || $groundMovements !== [] || ! empty($statistics);

        $payload = [
            'available' => $available,
            'source' => 'MAGMA Private API v2 · PVMBG',
            'fetched_at' => now()->toIso8601String(),
            'period_days' => $period,
            'volcano_levels' => $volcanoLevels,
            'statistics' => [
                'var' => (int) ($statistics['var'] ?? 0),
                'ven' => (int) ($statistics['ven'] ?? 0),
                'vona' => (int) ($statistics['vona'] ?? 0),
            ],
            'rektek' => $normalizedRektek,
            'ground_movements' => $groundMovements,
            'press_releases' => $pressReleases,
        ];

        if ($available) {
            Cache::put($cacheKey, $payload, self::DASHBOARD_TTL_SECONDS);
        }

        return $payload;
    }

    /**
     * Clean HTML fragments (from PVMBG earthquake/VAR fields) into plain text.
     */
    public function cleanHtmlText(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $decoded = html_entity_decode(strip_tags($value), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $cleaned = trim(preg_replace('/\s+/u', ' ', $decoded) ?? '');

        return $cleaned !== '' ? $cleaned : null;
    }

    /**
     * Split numbered recommendation HTML/text into a clean list of steps.
     *
     * @return list<string>
     */
    public function parseRecommendations(mixed $value): array
    {
        if (! is_string($value) || trim($value) === '') {
            return [];
        }

        $withBreaks = preg_replace('/<\/(?:p|li|div|br)\s*>/i', "\n", $value) ?? $value;
        $decoded = html_entity_decode(strip_tags($withBreaks), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $lines = preg_split('/\r?\n+/', $decoded) ?: [];

        $steps = [];
        foreach ($lines as $line) {
            $clean = trim(preg_replace('/^\d+\.\s*/', '', trim(preg_replace('/\s+/u', ' ', $line) ?? '')) ?? '');
            if ($clean !== '') {
                $steps[] = $clean;
            }
        }

        return $steps;
    }

    /**
     * @param  array<string, scalar>  $query
     * @return array<mixed>|null
     */
    private function getJson(string $path, array $query = []): ?array
    {
        $token = $this->resolveToken();
        if ($token === null) {
            return null;
        }

        try {
            $response = $this->authenticatedClient($token)
                ->get($this->baseUrl().$path, $query);

            if ($response->status() === 429) {
                Log::warning('MAGMA v2 rate limit reached.', [
                    'path' => $path,
                    'retry_after' => $response->header('Retry-After'),
                ]);

                return null;
            }

            if ($response->status() === 401 || $response->status() === 403) {
                Log::warning('MAGMA v2 authentication rejected.', [
                    'path' => $path,
                    'status' => $response->status(),
                ]);

                return null;
            }

            if (! $response->successful()) {
                Log::warning('MAGMA v2 request failed.', [
                    'path' => $path,
                    'status' => $response->status(),
                ]);

                return null;
            }

            $json = $response->json();

            return is_array($json) ? $json : null;
        } catch (Throwable $exception) {
            Log::warning('MAGMA v2 request exception.', [
                'path' => $path,
                'error' => $exception->getMessage(),
            ]);

            return null;
        }
    }

    private function authenticatedClient(string $token): PendingRequest
    {
        $connectTimeout = max(10, (int) config('magma.connect_timeout_seconds', 10));
        $timeout = max(25, (int) config('magma.timeout_seconds', 25));

        return Http::withOptions(['verify' => $this->resolveVerifyOption()])
            ->connectTimeout($connectTimeout)
            ->timeout($timeout)
            ->withToken($token)
            ->acceptJson()
            ->retry([300], 0, function (Throwable $exception): bool {
                // Retry only transient connection errors or 5xx; never retry 429 in a loop
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException && $exception->response->serverError());
            }, throw: false);
    }

    private function normalizeDate(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            return Carbon::parse($value)->toIso8601String();
        } catch (Throwable) {
            return $value;
        }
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
}
