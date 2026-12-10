<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\VolcanoLevel;
use App\Models\Volcano;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MagmaPublicApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        config()->set('magma.public_enabled', true);
        config()->set('magma.public_base_url', 'https://vsi.esdm.go.id/data');
    }

    public function test_location_awareness_returns_normalized_four_hazard_domains(): void
    {
        Http::preventStrayRequests();

        Http::fake([
            'vsi.esdm.go.id/data/api/public/geohazard/my-location*' => Http::response([
                'success' => true,
                'data' => [
                    'provinsi' => 'JAWA TIMUR',
                    'kab_kota' => 'LUMAJANG',
                    'volcano' => [
                        'id' => 303,
                        'namobj' => 'SEMERU',
                        'remark' => 'sering terlanda aliran awan panas, aliran lava, lontaran atau guguran batu pijar',
                        'indga' => 3,
                    ],
                    'volcano_advisory' => [
                        'namobj' => 'Pemodelan Lahar',
                        'remark' => 'Provisional — survei deliniasi akurat masih berlangsung',
                        'indga' => 0,
                    ],
                    'ground_movement' => [
                        'unsur' => 'Menengah',
                        'keterangan' => 'Daerah kerentanan menengah untuk gerakan tanah. Gerakan tanah la*',
                        'wilayah' => 'Jawa Timur',
                        'zona' => '003',
                    ],
                    'earthquake' => [
                        'krbid' => '203',
                        'kelas' => 'Kawasan Rawan Bencana Gempabumi Menengah',
                        'namobj' => 'Skala intensitas VII-VIII MMI.',
                    ],
                    'tsunami' => null,
                ],
            ]),
        ]);

        $response = $this->getJson('/api/magma/public/location-awareness?lat=-8.108&lng=112.922');

        $response->assertOk()
            ->assertJsonPath('data.available', true)
            ->assertJsonPath('data.region.provinsi', 'JAWA TIMUR')
            ->assertJsonPath('data.region.kab_kota', 'LUMAJANG')
            ->assertJsonPath('data.hazards.volcano.name', 'SEMERU')
            ->assertJsonPath('data.hazards.volcano.krb_level', 3)
            ->assertJsonPath('data.hazards.volcano.krb_label', 'KRB III (Sangat Rawan)')
            ->assertJsonPath('data.hazards.volcano_advisory.is_provisional', true)
            ->assertJsonPath('data.hazards.ground_movement.level', 'Menengah')
            ->assertJsonPath('data.hazards.ground_movement.description', 'Daerah kerentanan menengah untuk gerakan tanah.')
            ->assertJsonPath('data.hazards.earthquake.class', 'Kawasan Rawan Bencana Gempabumi Menengah')
            ->assertJsonPath('data.hazards.tsunami', null)
            ->assertJsonPath('data.risk_summary.active_zones_count', 3)
            ->assertJsonPath('data.risk_summary.highest_risk', 'tinggi');
    }

    public function test_location_awareness_rejects_missing_coords_and_handles_outside_indonesia(): void
    {
        $this->getJson('/api/magma/public/location-awareness')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['lat', 'lng']);

        Http::preventStrayRequests();

        $this->getJson('/api/magma/public/location-awareness?lat=35.676&lng=139.650')
            ->assertOk()
            ->assertJsonPath('data.available', false)
            ->assertJsonPath('data.reason', 'outside_indonesia');
    }

    public function test_location_awareness_degrades_gracefully_on_connection_failure(): void
    {
        Http::preventStrayRequests();
        Http::fake([
            'vsi.esdm.go.id/data/api/public/geohazard/my-location*' => Http::failedConnection(),
        ]);

        $this->getJson('/api/magma/public/location-awareness?lat=-7.542&lng=110.446')
            ->assertOk()
            ->assertJsonPath('data.available', false)
            ->assertJsonPath('data.reason', 'connection_failed');
    }

    public function test_cap_feed_parses_atom_xml_enriches_details_and_builds_analytics(): void
    {
        Http::preventStrayRequests();
        $this->fakeCapPublicEndpoints();

        $response = $this->getJson('/api/magma/public/cap-feed?limit=10&enrich=5');

        $response->assertOk()
            ->assertJsonPath('data.available', true)
            ->assertJsonPath('data.analytics.totals.total_entries', 2)
            ->assertJsonPath('data.analytics.totals.ven_count', 1)
            ->assertJsonPath('data.analytics.totals.vona_count', 1)
            ->assertJsonPath('data.analytics.totals.unique_volcanoes_count', 2)
            ->assertJsonPath('data.analytics.aviation_by_alert.ORANGE', 1)
            ->assertJsonPath('data.analytics.ash_direction_counts.Utara', 1)
            ->assertJsonPath('data.analytics.ash_direction_counts.Barat Laut', 1)
            ->assertJsonCount(1, 'data.analytics.map_polygons')
            ->assertJsonCount(2, 'data.analytics.eruption_telemetry')
            ->assertJsonPath('data.alerts.0.enriched', true)
            ->assertJsonPath('data.alerts.0.detail.amplitude_mm', 28)
            ->assertJsonPath('data.alerts.1.detail.ash_height_m', 600);
    }

    public function test_cap_detail_and_map_layers_endpoints_work_and_validate_inputs(): void
    {
        Http::preventStrayRequests();
        $this->fakeCapPublicEndpoints();

        Http::fake([
            'vsi.esdm.go.id/data/api/public/geohazard/map-layer/layers' => Http::response([
                'success' => true,
                'data' => [
                    'workspaces' => ['pmbgi', 'stakeholder_pvmbg'],
                    'layers' => [],
                ],
            ]),
            'vsi.esdm.go.id/data/api/public/cap/vona/latest/263300' => Http::response(
                $this->sampleVonaXml(),
                200,
                ['Content-Type' => 'application/xml']
            ),
        ]);

        $this->getJson('/api/magma/public/cap/ven/ce3ec005-4832-44d9-81a0-e28448839893')
            ->assertOk()
            ->assertJsonPath('data.volcano_name', 'Ibu')
            ->assertJsonPath('data.level_number', 2);

        $this->getJson('/api/magma/public/cap/invalid/123')
            ->assertUnprocessable();

        $this->getJson('/api/magma/public/cap/vona/volcano/263300')
            ->assertOk()
            ->assertJsonPath('data.aviation_color_code', 'ORANGE')
            ->assertJsonPath('data.ash_height_m', 600);

        $this->getJson('/api/magma/public/cap/vona/volcano/abc')
            ->assertUnprocessable();

        $this->getJson('/api/magma/public/map-layers')
            ->assertOk()
            ->assertJsonPath('data.available', true)
            ->assertJsonPath('data.wms_version', '1.1.1')
            ->assertJsonPath('data.workspaces.0', 'pmbgi');
    }

    public function test_magma_poll_syncs_volcanoes_from_public_cap_feed(): void
    {
        $this->seed(DatabaseSeeder::class);
        Http::preventStrayRequests();
        $this->fakeCapPublicEndpoints();

        $this->artisan('magma:poll')->assertSuccessful();

        $semeru = Volcano::where('slug', 'semeru')->first();
        $this->assertNotNull($semeru);
        $this->assertSame('ORANGE', $semeru->vona_code);

        $ibu = Volcano::where('slug', 'ibu')->first();
        $this->assertNotNull($ibu);
        $this->assertSame('Gunung Ibu', $ibu->name);
        $this->assertSame(VolcanoLevel::Waspada, $ibu->level);
        $this->assertSame('Maluku Utara', $ibu->province);
        $this->assertNotEmpty($ibu->recommendations);
    }

    private function fakeCapPublicEndpoints(): void
    {
        Http::fake([
            'vsi.esdm.go.id/data/api/public/cap/feed' => Http::response(
                $this->sampleAtomFeedXml(),
                200,
                ['Content-Type' => 'application/atom+xml']
            ),
            'vsi.esdm.go.id/data/api/public/cap/ven/ce3ec005-4832-44d9-81a0-e28448839893' => Http::response(
                $this->sampleVenXml(),
                200,
                ['Content-Type' => 'application/xml']
            ),
            'vsi.esdm.go.id/data/api/public/cap/vona/2026SMR2316' => Http::response(
                $this->sampleVonaXml(),
                200,
                ['Content-Type' => 'application/xml']
            ),
        ]);
    }

    private function sampleAtomFeedXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
    <id>urn:magma:cap:feed</id>
    <title>MAGMA Indonesia — Volcano Alerts (CAP)</title>
    <updated>2026-12-10T12:20:00+07:00</updated>
    <entry>
        <id>urn:magma:ven:ce3ec005-4832-44d9-81a0-e28448839893</id>
        <title>Ibu — Volcanic Eruption — Level II (Waspada)</title>
        <updated>2026-12-10T12:18:00+09:00</updated>
        <link rel="alternate" type="application/xml" href="https://vsi.esdm.go.id/data/api/public/cap/ven/ce3ec005-4832-44d9-81a0-e28448839893"/>
        <summary>Erupsi ini terekam di seismograf dengan amplitudo maksimum 28.0 mm dan durasi 55.0 detik.</summary>
    </entry>
    <entry>
        <id>urn:magma:vona:2026SMR2316</id>
        <title>Semeru — Volcanic Ash — ORANGE</title>
        <updated>2026-12-10T09:11:00+07:00</updated>
        <link rel="alternate" type="application/xml" href="https://vsi.esdm.go.id/data/api/public/cap/vona/2026SMR2316"/>
        <summary>Ash cloud 600 m above summit moving north.</summary>
    </entry>
</feed>
XML;
    }

    private function sampleVenXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>ce3ec005-4832-44d9-81a0-e28448839893</identifier>
  <sender>magma.esdm.go.id</sender>
  <sent>2026-12-10T12:18:00+09:00</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Public</scope>
  <info>
    <language>id-ID</language>
    <category>Geo</category>
    <event>Volcanic Eruption</event>
    <urgency>Expected</urgency>
    <severity>Severe</severity>
    <certainty>Observed</certainty>
    <effective>2026-12-10T12:18:00+09:00</effective>
    <expires>2026-12-10T18:18:00+09:00</expires>
    <senderName>PVMBG / MAGMA Indonesia</senderName>
    <headline>Ibu — Volcanic Eruption — Level II (Waspada)</headline>
    <description>Erupsi ini terekam di seismograf dengan amplitudo maksimum 28.0 mm dan durasi 55.0 detik.</description>
    <instruction>1. Masyarakat agar tidak beraktivitas di dalam radius 2 km dari kawah aktif G. Ibu.
2. Gunakan masker dan kacamata pelindung bila terjadi hujan abu.</instruction>
    <web>https://magma.esdm.go.id/volcano/eruption-notice/ce3ec005-4832-44d9-81a0-e28448839893/detail</web>
    <parameter><valueName>alert_level</valueName><value>Level II (Waspada)</value></parameter>
    <parameter><valueName>ash_height_m</valueName><value>400</value></parameter>
    <parameter><valueName>ash_color</valueName><value>Kelabu</value></parameter>
    <parameter><valueName>ash_direction</valueName><value>Barat Laut</value></parameter>
    <parameter><valueName>ash_intensity</valueName><value>Sedang</value></parameter>
    <parameter><valueName>amplitude_mm</valueName><value>28.0</value></parameter>
    <parameter><valueName>duration_s</valueName><value>55.0</value></parameter>
    <area>
      <areaDesc>Ibu (Halmahera Barat, Maluku Utara)</areaDesc>
      <polygon>1.477,127.634 1.481,127.621 1.507,127.620 1.512,127.639 1.477,127.634</polygon>
      <geocode><valueName>smithsonian</valueName><value>268030</value></geocode>
    </area>
  </info>
</alert>
XML;
    }

    private function sampleVonaXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>2026SMR2316</identifier>
  <sender>magma.esdm.go.id</sender>
  <sent>2026-12-10T09:11:00+07:00</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Public</scope>
  <info>
    <language>en-US</language>
    <category>Geo</category>
    <event>Volcanic Ash</event>
    <urgency>Expected</urgency>
    <severity>Severe</severity>
    <certainty>Observed</certainty>
    <effective>2026-12-10T09:11:00+07:00</effective>
    <expires>2026-12-10T15:11:00+07:00</expires>
    <senderName>PVMBG / MAGMA Indonesia</senderName>
    <headline>Semeru — Volcanic Ash — ORANGE</headline>
    <description>Eruption with volcanic ash cloud at 0211 UTC (0911 local). Best estimate of ash-cloud top is 600 M above summit.</description>
    <web>https://magma.esdm.go.id/volcano/vona/issued/2026SMR2316/detail</web>
    <parameter><valueName>notice_number</valueName><value>2026SMR2316</value></parameter>
    <parameter><valueName>aviation_color_code</valueName><value>ORANGE</value></parameter>
    <parameter><valueName>previous_color_code</valueName><value>ORANGE</value></parameter>
    <parameter><valueName>ash_height_m</valueName><value>600</value></parameter>
    <parameter><valueName>ash_color</valueName><value>Kelabu</value></parameter>
    <parameter><valueName>ash_direction</valueName><value>Utara</value></parameter>
    <parameter><valueName>ash_intensity</valueName><value>Tebal</value></parameter>
    <parameter><valueName>amplitude_mm</valueName><value>22.0</value></parameter>
    <parameter><valueName>duration_s</valueName><value>123.0</value></parameter>
    <area>
      <areaDesc>Semeru (Lumajang, Malang, Jawa Timur)</areaDesc>
      <circle>-8.108000,112.920000 10</circle>
      <geocode><valueName>smithsonian</valueName><value>263300</value></geocode>
    </area>
  </info>
</alert>
XML;
    }
}
