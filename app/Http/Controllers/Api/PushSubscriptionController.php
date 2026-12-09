<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PushSubscription;
use App\Services\GeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    public function __construct(
        public GeoService $geoService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'endpoint' => ['required', 'string', 'max:2000'],
            'keys' => ['nullable', 'array'],
            'area_geohash' => ['nullable', 'string', 'min:3', 'max:8'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'volcano_ids' => ['nullable', 'array'],
            'volcano_ids.*' => ['string', 'max:64'],
            'hazards' => ['nullable', 'array'],
            'hazards.*' => ['string', 'in:VOLCANO,EARTHQUAKE,TSUNAMI,LANDSLIDE'],
            'min_magnitude' => ['nullable', 'numeric', 'min:2.0', 'max:9.0'],
            'quiet_hours' => ['nullable', 'array', 'size:2'],
            'quiet_hours.*' => ['string', 'regex:/^\d{2}:\d{2}$/'],
        ]);

        $areaGeohash = $validated['area_geohash']
            ?? (isset($validated['lat'], $validated['lng'])
                ? $this->geoService->encodeGeohash((float) $validated['lat'], (float) $validated['lng'], 5)
                : 'qw3x8');

        $endpointHash = hash('sha256', (string) $validated['endpoint']);

        $subscription = PushSubscription::updateOrCreate(
            ['endpoint_hash' => $endpointHash],
            [
                'endpoint' => (string) $validated['endpoint'],
                'keys' => $validated['keys'] ?? [],
                'area_geohash' => substr((string) $areaGeohash, 0, 5),
                'volcano_ids' => $validated['volcano_ids'] ?? ['semeru'],
                'hazards' => $validated['hazards'] ?? ['VOLCANO', 'EARTHQUAKE'],
                'min_magnitude' => (float) ($validated['min_magnitude'] ?? 4.5),
                'quiet_hours' => $validated['quiet_hours'] ?? null,
            ]
        );

        return response()->json([
            'id' => $subscription->id,
            'area_geohash' => $subscription->area_geohash,
            'volcano_ids' => $subscription->volcano_ids,
            'message' => 'Langganan notifikasi berhasil disimpan (hanya kode area kasar disimpan demi privasi).',
        ], 201);
    }

    public function destroy(string $id): JsonResponse
    {
        $subscription = PushSubscription::find($id);
        if ($subscription === null) {
            return response()->json(['message' => 'Langganan tidak ditemukan.'], 404);
        }

        $subscription->delete();

        return response()->json([
            'message' => 'Langganan notifikasi telah dihapus permanen.',
        ]);
    }
}
