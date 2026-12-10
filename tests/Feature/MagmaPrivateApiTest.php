<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\VolcanoLevel;
use App\Models\Earthquake;
use App\Models\Volcano;
use App\Services\MagmaPrivateApiService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MagmaPrivateApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        config()->set('magma.base_url', 'https://vsi.esdm.go.id/data');
        config()->set('magma.api_key', 'test-bearer-token');
        config()->set('magma.app_id', '');
        config()->set('magma.secret_key', '');
        config()->set('magma.public_enabled', false);
    }

    public function test_dashboard_endpoint_aggregates_and_caches_private_api_v2_data(): void
    {
        Http::preventStrayRequests();
        Http::fake($this->fakeDashboardResponses());

        $response = $this->getJson('/api/magma/v2/dashboard?period=7');

        $response->assertOk()
            ->assertJsonPath('data.available', true)
            ->assertJsonPath('data.period_days', 7)
            ->assertJsonPath('data.volcano_levels.0.level', 3)
            ->assertJsonPath('data.volcano_levels.0.count', 4)
            ->assertJsonPath('data.statistics.var', 420)
            ->assertJsonPath('data.statistics.ven', 18)
            ->assertJsonPath('data.statistics.vona', 12)
            ->assertJsonPath('data.rektek.0.domain', 'lapsus')
            ->assertJsonPath('data.ground_movements.0.id', 'GT-2026-001')
            ->assertJsonPath('data.ground_movements.0.regency', 'Bandung Barat')
            ->assertJsonPath('data.press_releases.0.id', 'PR-2026-001')
            ->assertJsonPath('data.press_releases.0.volcano_name', 'Semeru');

        // Second request must be served from cache without additional upstream HTTP calls
        $this->getJson('/api/magma/v2/dashboard?period=7')->assertOk();

        Http::assertSentCount(5);
        Http::assertSent(fn (Request $request): bool => $request->hasHeader('Authorization', 'Bearer test-bearer-token'));
    }

    public function test_ground_movements_and_press_releases_endpoints_validate_and_return_data(): void
    {
        Http::preventStrayRequests();
        Http::fake($this->fakeDashboardResponses());

        $this->getJson('/api/magma/v2/ground-movements?limit=5')
            ->assertOk()
            ->assertJsonPath('meta.available', true)
            ->assertJsonPath('data.0.title', 'Gerakan Tanah di Kecamatan Lembang');

        $this->getJson('/api/magma/v2/press-releases?limit=4')
            ->assertOk()
            ->assertJsonPath('meta.available', true)
            ->assertJsonPath('data.0.title', 'Perkembangan Aktivitas Gunung Semeru');

        $this->getJson('/api/magma/v2/dashboard?period=99')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['period']);

        $this->getJson('/api/magma/v2/ground-movements?limit=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['limit']);
    }

    public function test_magma_poll_syncs_volcanoes_var_and_earthquakes_via_private_api_v2(): void
    {
        $this->seed(DatabaseSeeder::class);

        // Put one volcano into simulated state to ensure sync does not overwrite it
        Volcano::where('slug', 'merapi')->update([
            'level' => VolcanoLevel::Awas,
            'is_simulated' => true,
        ]);

        Http::preventStrayRequests();
        Http::fake([
            'vsi.esdm.go.id/data/api/v2/volcano/list' => Http::response([
                [
                    'ga_code' => 'SMR',
                    'ga_nama_gapi' => 'Semeru',
                    'ga_prov_gapi' => 'Jawa Timur',
                    'ga_elev_gapi' => '3676',
                    'ga_lat_gapi' => '-8.108',
                    'ga_lon_gapi' => '112.922',
                    'ga_status' => 3,
                    'since' => ['date' => '2026-12-10 06:00:00'],
                ],
                [
                    'ga_code' => 'MER',
                    'ga_nama_gapi' => 'Merapi',
                    'ga_prov_gapi' => 'DI Yogyakarta',
                    'ga_elev_gapi' => '2968',
                    'ga_lat_gapi' => '-7.5407',
                    'ga_lon_gapi' => '110.4457',
                    'ga_status' => 2,
                    'since' => ['date' => '2026-12-10 06:00:00'],
                ],
                [
                    'ga_code' => 'LWO',
                    'ga_nama_gapi' => 'Lewotobi Laki-laki',
                    'ga_prov_gapi' => 'Nusa Tenggara Timur',
                    'ga_elev_gapi' => '1584',
                    'ga_lat_gapi' => '-8.5419',
                    'ga_lon_gapi' => '122.7753',
                    'ga_status' => 4,
                    'since' => ['date' => '2026-12-10 05:00:00'],
                ],
            ]),
            'vsi.esdm.go.id/data/api/v2/volcano/var' => Http::response([
                [
                    'gunung_api' => [
                        'code' => 'SMR',
                        'nama' => 'Semeru',
                        'status' => 3,
                    ],
                    'laporan_terakhir' => [
                        'tanggal' => '2026-12-10 08:00:00',
                        'visual' => ['deskripsi' => 'Gunung Api terlihat jelas. Teramati asap kawah putih tebal 500 m.'],
                        'klimatologi' => ['deskripsi' => 'Cuaca cerah hingga berawan, angin lemah ke utara.'],
                        'gempa' => ['deskripsi' => ['25 kali gempa Letusan/Erupsi dengan amplitudo 15-22 mm.']],
                        'rekomendasi' => '<p>1. Tidak melakukan aktivitas apapun di sektor tenggara dalam radius 13 km dari puncak.</p><p>2. Mewaspadai potensi awan panas guguran dan lahar.</p>',
                    ],
                ],
            ]),
            'vsi.esdm.go.id/data/api/v2/earthquake-tsunami*' => Http::response([
                'data' => [
                    [
                        'id' => '20261210-EQ-LIVE-01',
                        'judul' => 'Gempabumi M 5.8 Laut Banda',
                        'deskripsi' => '<p>Gempa tektonik akibat aktivitas subduksi di Laut Banda.</p>',
                        'local_datetime' => '2026-12-10 11:30:00',
                        'time_zone' => 'WIT',
                        'magnitude' => 5.8,
                        'kedalaman' => 112.5,
                        'latitude' => -6.42,
                        'longitude' => 130.15,
                        'kota_terdekat' => '180 km Barat Laut Kepulauan Tanimbar, Maluku',
                        'intensitas' => 'III-IV MMI di Saumlaki',
                        'berpotensi_tsunami' => false,
                        'share' => ['url' => 'https://magma.esdm.go.id/v1/gempabumi-tsunami/20261210-EQ-LIVE-01'],
                    ],
                ],
            ]),
        ]);

        $this->artisan('magma:poll')->assertSuccessful();

        $semeru = Volcano::where('slug', 'semeru')->first();
        $this->assertNotNull($semeru);
        $this->assertSame(VolcanoLevel::Siaga, $semeru->level);
        $this->assertSame(13.0, $semeru->danger_radius_km);
        $this->assertStringContainsString('asap kawah putih tebal 500 m', (string) $semeru->report_text);
        $this->assertCount(2, $semeru->recommendations ?? []);

        // Simulated Merapi must retain its simulated Awas status
        $merapi = Volcano::where('slug', 'merapi')->first();
        $this->assertNotNull($merapi);
        $this->assertTrue($merapi->is_simulated);
        $this->assertSame(VolcanoLevel::Awas, $merapi->level);

        // New volcano from /api/v2/volcano/list must be created
        $lewotobi = Volcano::where('slug', 'lewotobi-laki-laki')->first();
        $this->assertNotNull($lewotobi);
        $this->assertSame(VolcanoLevel::Awas, $lewotobi->level);
        $this->assertSame('Nusa Tenggara Timur', $lewotobi->province);

        // Live earthquake synced and demo seeder quakes removed
        $this->assertDatabaseHas('earthquakes', [
            'external_id' => '20261210-EQ-LIVE-01',
            'region' => '180 km Barat Laut Kepulauan Tanimbar, Maluku',
        ]);
        $this->assertSame(0, Earthquake::where('external_id', 'like', 'MAGMA-EQ-20261209-%')->count());

        // National live earthquakes remain visible in /api/hazards even when epicenter > 300 km away
        $this->getJson('/api/hazards?lat=-8.1794&lng=113.0631&radius=250')
            ->assertOk()
            ->assertJsonPath('meta.private_api_active', true)
            ->assertJsonPath('earthquakes.0.external_id', '20261210-EQ-LIVE-01');
    }

    public function test_stakeholder_login_reuses_token_and_enforces_one_hour_cooldown(): void
    {
        config()->set('magma.api_key', '');
        config()->set('magma.app_id', 'app-id-test');
        config()->set('magma.secret_key', 'secret-key-test');

        Http::preventStrayRequests();
        Http::fake([
            'vsi.esdm.go.id/data/api/login/stakeholder*' => Http::response([
                'type' => 'Bearer',
                'token' => 'fresh-jwt-token-xyz',
                'expired_at' => '2026-12-13 00:00:00',
            ]),
        ]);

        $service = app(MagmaPrivateApiService::class);
        $token1 = $service->resolveToken();
        $token2 = $service->resolveToken();

        $this->assertSame('fresh-jwt-token-xyz', $token1);
        $this->assertSame('fresh-jwt-token-xyz', $token2);
        Http::assertSentCount(1);

        // If token cache is cleared within the hour, cooldown prevents hitting /api/login/stakeholder again
        Cache::forget('magma:v2:bearer_token');
        $this->assertNull($service->resolveToken());
        Http::assertSentCount(1);
    }

    public function test_private_api_degrades_gracefully_on_rate_limit_or_auth_failure(): void
    {
        Http::preventStrayRequests();
        Http::fake([
            'vsi.esdm.go.id/data/api/v2/*' => Http::response(['message' => 'Too Many Requests'], 429, ['Retry-After' => '60']),
        ]);

        $this->getJson('/api/magma/v2/dashboard?period=7')
            ->assertOk()
            ->assertJsonPath('data.available', false)
            ->assertJsonPath('data.ground_movements', []);
    }

    /**
     * @return array<string, mixed>
     */
    private function fakeDashboardResponses(): array
    {
        return [
            'vsi.esdm.go.id/data/api/v2/geohazard-dashboard/gunung-api' => Http::response([
                'latest' => [
                    [
                        'level' => 3,
                        'status' => 'Siaga',
                        'jumlah' => 4,
                        'daftar_gunungapi' => ['Semeru', 'Merapi', 'Ili Lewotolok', 'Karangetang'],
                    ],
                ],
            ]),
            'vsi.esdm.go.id/data/api/v2/geohazard-dashboard/rektek' => Http::response([
                'lapsus' => [
                    'date' => '2026-12-10 09:00:00',
                    'context' => 'Peningkatan aktivitas Gunung Semeru',
                    'url' => 'https://magma.esdm.go.id/v1/press-release/1',
                ],
                'gerakan-tanah' => [
                    'date' => '2026-12-10 07:30:00',
                    'context' => 'Tanggapan gerakan tanah Bandung Barat',
                    'url' => 'https://magma.esdm.go.id/v1/gerakan-tanah/1',
                ],
            ]),
            'vsi.esdm.go.id/data/api/v2/geohazard-dashboard/statistics*' => Http::response([
                'var' => 420,
                'ven' => 18,
                'vona' => 12,
            ]),
            'vsi.esdm.go.id/data/api/v2/ground-movement*' => Http::response([
                'data' => [
                    [
                        'id' => 'GT-2026-001',
                        'judul' => 'Gerakan Tanah di Kecamatan Lembang',
                        'pelapor' => 'Tim Tanggap Darurat PVMBG',
                        'iso_datetime' => '2026-12-10T06:00:00+07:00',
                        'latitude' => -6.812,
                        'longitude' => 107.618,
                        'provinsi' => 'Jawa Barat',
                        'kabupaten_kota' => 'Bandung Barat',
                        'kecamatan' => 'Lembang',
                        'kelurahan' => 'Cikole',
                        'deskripsi' => '<p>Longsoran tebing memutus sebagian bahu jalan.</p>',
                        'kerentanan' => 'Menengah - Tinggi',
                        'rekomendasi' => '<p>Warga sekitar lereng waspada saat hujan deras.</p>',
                        'share' => ['url' => 'https://magma.esdm.go.id/v1/gerakan-tanah/GT-2026-001'],
                    ],
                ],
            ]),
            'vsi.esdm.go.id/data/api/v2/press-release*' => Http::response([
                'data' => [
                    [
                        'id' => 'PR-2026-001',
                        'title' => 'Perkembangan Aktivitas Gunung Semeru',
                        'route' => 'gunung-api',
                        'letter_number' => '12/GL.03/BGV/2026',
                        'date' => '2026-12-10 08:00:00',
                        'author' => 'PVMBG Badan Geologi',
                        'volcano' => ['code' => 'SMR', 'name' => 'Semeru'],
                        'detail_url' => 'https://magma.esdm.go.id/v1/press-release/PR-2026-001',
                    ],
                ],
            ]),
        ];
    }
}
