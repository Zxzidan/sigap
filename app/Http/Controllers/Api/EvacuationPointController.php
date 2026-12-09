<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EvacuationPointResource;
use App\Models\EvacuationPoint;
use App\Services\GeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EvacuationPointController extends Controller
{
    public function __construct(
        public GeoService $geoService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = EvacuationPoint::with('volcano');

        if ($request->filled('volcano')) {
            $slug = (string) $request->query('volcano');
            $query->whereHas('volcano', fn ($q) => $q->where('slug', $slug));
        }

        $lat = $request->filled('lat') ? (float) $request->query('lat') : null;
        $lng = $request->filled('lng') ? (float) $request->query('lng') : null;

        $points = $query->get()->map(function (EvacuationPoint $point) use ($lat, $lng): EvacuationPoint {
            if ($lat !== null && $lng !== null) {
                $point->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $point->lat, $point->lng));
            }

            return $point;
        });

        if ($lat !== null && $lng !== null) {
            $points = $points->sortBy(fn (EvacuationPoint $p): float => (float) $p->getAttribute('distance_km'))->values();
        }

        return response()->json([
            'data' => EvacuationPointResource::collection($points),
        ]);
    }
}
