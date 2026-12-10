<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EarthquakeResource;
use App\Http\Resources\EvacuationPointResource;
use App\Http\Resources\VolcanoResource;
use App\Models\Earthquake;
use App\Models\EvacuationPoint;
use App\Models\Volcano;
use App\Services\GeoService;
use App\Services\MagmaPrivateApiService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HazardController extends Controller
{
    public function __construct(
        public GeoService $geoService,
        public MagmaPrivateApiService $privateApiService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'radius' => ['nullable', 'numeric', 'min:10', 'max:1000'],
        ]);

        $lat = isset($validated['lat']) ? (float) $validated['lat'] : null;
        $lng = isset($validated['lng']) ? (float) $validated['lng'] : null;
        $radius = isset($validated['radius']) ? (float) $validated['radius'] : 250.0;

        $volcanoes = Volcano::with('evacuationPoints')->get()->map(function (Volcano $volcano) use ($lat, $lng): Volcano {
            if ($lat !== null && $lng !== null) {
                $volcano->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $volcano->lat, $volcano->lng));
            }

            return $volcano;
        });

        if ($lat !== null && $lng !== null) {
            $volcanoes = $volcanoes
                ->filter(fn (Volcano $v): bool => (float) $v->getAttribute('distance_km') <= $radius || $v->level->value >= 3)
                ->sortBy(fn (Volcano $v): float => (float) $v->getAttribute('distance_km'))
                ->values();
        } else {
            $volcanoes = $volcanoes->sortByDesc(fn (Volcano $v): int => $v->level->value)->values();
        }

        $earthquakes = Earthquake::orderByDesc('occurred_at')->limit(12)->get()->map(function (Earthquake $quake) use ($lat, $lng): Earthquake {
            if ($lat !== null && $lng !== null) {
                $quake->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $quake->lat, $quake->lng));
            }

            return $quake;
        })->values();

        $evacPoints = EvacuationPoint::with('volcano')->get()->map(function (EvacuationPoint $point) use ($lat, $lng): EvacuationPoint {
            if ($lat !== null && $lng !== null) {
                $point->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $point->lat, $point->lng));
            }

            return $point;
        });

        if ($lat !== null && $lng !== null) {
            $evacPoints = $evacPoints->sortBy(fn (EvacuationPoint $p): float => (float) $p->getAttribute('distance_km'))->values();
        }

        $isSimulationActive = Volcano::where('is_simulated', true)->exists();
        $latestFetch = Volcano::max('fetched_at');

        return response()->json([
            'volcanoes' => VolcanoResource::collection($volcanoes),
            'earthquakes' => EarthquakeResource::collection($earthquakes),
            'evacuation_points' => EvacuationPointResource::collection($evacPoints),
            'meta' => [
                'is_simulation_active' => $isSimulationActive,
                'private_api_active' => $this->privateApiService->isConfigured(),
                'fetched_at' => $latestFetch ? Carbon::parse((string) $latestFetch)->toIso8601String() : now()->toIso8601String(),
                'source' => $this->privateApiService->isConfigured()
                    ? 'MAGMA API v2 · PVMBG'
                    : 'MAGMA Indonesia · PVMBG',
            ],
        ]);
    }
}
