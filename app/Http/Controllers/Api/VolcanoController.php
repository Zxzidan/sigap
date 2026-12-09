<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VolcanoResource;
use App\Models\Volcano;
use App\Services\AiSummaryService;
use App\Services\GeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VolcanoController extends Controller
{
    public function __construct(
        public GeoService $geoService,
        public AiSummaryService $aiSummaryService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $lat = $request->filled('lat') ? (float) $request->query('lat') : null;
        $lng = $request->filled('lng') ? (float) $request->query('lng') : null;

        $volcanoes = Volcano::with('evacuationPoints')->get()->map(function (Volcano $volcano) use ($lat, $lng): Volcano {
            if ($lat !== null && $lng !== null) {
                $volcano->setAttribute('distance_km', $this->geoService->distanceKm($lat, $lng, $volcano->lat, $volcano->lng));
            }

            return $volcano;
        })->sortByDesc(fn (Volcano $v): int => $v->level->value)->values();

        return response()->json([
            'data' => VolcanoResource::collection($volcanoes),
            'meta' => [
                'source' => 'MAGMA Indonesia · PVMBG',
                'is_simulation_active' => Volcano::where('is_simulated', true)->exists(),
            ],
        ]);
    }

    public function show(Request $request, Volcano $volcano): JsonResponse
    {
        $volcano->load('evacuationPoints');

        if ($request->filled('lat') && $request->filled('lng')) {
            $volcano->setAttribute(
                'distance_km',
                $this->geoService->distanceKm(
                    (float) $request->query('lat'),
                    (float) $request->query('lng'),
                    $volcano->lat,
                    $volcano->lng,
                )
            );
        }

        $aiSummary = $volcano->report_text !== null
            ? $this->aiSummaryService->summarize($volcano->report_text)
            : null;

        return response()->json([
            'data' => new VolcanoResource($volcano),
            'ai_summary' => $aiSummary,
        ]);
    }
}
