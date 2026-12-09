<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EarthquakeResource;
use App\Models\Earthquake;
use App\Services\GeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EarthquakeController extends Controller
{
    public function __construct(
        public GeoService $geoService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $minMag = $request->filled('minMag') ? (float) $request->query('minMag') : 0.0;
        $limit = min(50, max(1, (int) $request->query('limit', 20)));
        $lat = $request->filled('lat') ? (float) $request->query('lat') : null;
        $lng = $request->filled('lng') ? (float) $request->query('lng') : null;

        $quakes = Earthquake::where('magnitude', '>=', $minMag)
            ->orderByDesc('occurred_at')
            ->limit($limit)
            ->get()
            ->map(function (Earthquake $quake) use ($lat, $lng): Earthquake {
                if ($lat !== null && $lng !== null) {
                    $quake->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $quake->lat, $quake->lng));
                }

                return $quake;
            });

        return response()->json([
            'data' => EarthquakeResource::collection($quakes),
            'meta' => [
                'source' => 'MAGMA Indonesia · PVMBG / BMKG',
            ],
        ]);
    }

    public function show(Request $request, Earthquake $earthquake): JsonResponse
    {
        if ($request->filled('lat') && $request->filled('lng')) {
            $earthquake->setAttribute(
                'distance_km',
                $this->geoService->distanceKm(
                    (float) $request->query('lat'),
                    (float) $request->query('lng'),
                    $earthquake->lat,
                    $earthquake->lng,
                )
            );
        }

        return response()->json([
            'data' => new EarthquakeResource($earthquake),
            'guidance' => [
                'actions' => [
                    'Saat terjadi guncangan: Merunduk, Berlindung di bawah meja kokoh, dan Bertahan.',
                    'Setelah guncangan berhenti, keluar menuju lapangan terbuka, jauhi bangunan retak, kaca, dan tiang listrik.',
                    'Waspada gempa susulan; periksa kebocoran gas atau listrik sebelum menyalakan api.',
                ],
                'tsunami_note' => $earthquake->tsunami_potential
                    ? 'PERHATIAN: Gempa ini memiliki potensi tsunami. Warga pesisir segera menjauh ke dataran tinggi.'
                    : 'Berdasarkan data awal, tidak terdeteksi potensi tsunami. Tetap verifikasi peringatan resmi BMKG/MAGMA bila berada di pesisir.',
            ],
        ]);
    }
}
