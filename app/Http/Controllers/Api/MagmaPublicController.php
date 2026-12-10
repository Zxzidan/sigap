<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\MagmaAdapterService;
use App\Services\MagmaPublicApiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MagmaPublicController extends Controller
{
    public function __construct(
        public MagmaPublicApiService $magmaPublicApi,
        public MagmaAdapterService $magmaAdapter,
    ) {}

    /**
     * GET /api/magma/public/location-awareness?lat=...&lng=...
     */
    public function locationAwareness(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $data = $this->magmaPublicApi->locationAwareness(
            (float) $validated['lat'],
            (float) $validated['lng'],
        );

        return response()->json(['data' => $data]);
    }

    /**
     * GET /api/magma/public/cap-feed?limit=30&enrich=10
     */
    public function capFeed(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
            'enrich' => ['nullable', 'integer', 'min:0', 'max:20'],
            'sync' => ['nullable', 'boolean'],
        ]);

        $limit = isset($validated['limit']) ? (int) $validated['limit'] : 30;
        $enrich = isset($validated['enrich']) ? (int) $validated['enrich'] : 12;

        $feed = $this->magmaPublicApi->capFeed($limit, $enrich);

        if (! empty($validated['sync']) && ($feed['available'] ?? false)) {
            $this->magmaAdapter->syncFromCapFeed($feed);
        }

        return response()->json(['data' => $feed]);
    }

    /**
     * GET /api/magma/public/cap/{type}/{identifier}
     */
    public function capDetail(string $type, string $identifier): JsonResponse
    {
        if (! in_array($type, ['ven', 'vona'], true) || preg_match('/^[a-zA-Z0-9\-_]+$/', $identifier) !== 1) {
            return response()->json([
                'message' => 'Parameter tipe atau identifier CAP tidak valid.',
            ], 422);
        }

        $detail = $this->magmaPublicApi->capAlertDetail($type, $identifier);

        if ($detail === null) {
            return response()->json([
                'message' => 'Detail peringatan CAP tidak ditemukan atau layanan MAGMA sedang tidak dapat dijangkau.',
            ], 404);
        }

        return response()->json(['data' => $detail]);
    }

    /**
     * GET /api/magma/public/cap/vona/volcano/{smithsonianId}
     */
    public function latestVonaByVolcano(string $smithsonianId): JsonResponse
    {
        if (preg_match('/^\d{4,10}$/', $smithsonianId) !== 1) {
            return response()->json([
                'message' => 'Smithsonian ID harus berupa angka.',
            ], 422);
        }

        $detail = $this->magmaPublicApi->latestVonaBySmithsonian($smithsonianId);

        if ($detail === null) {
            return response()->json([
                'message' => 'Data VONA terbaru untuk gunung api tersebut tidak ditemukan.',
            ], 404);
        }

        return response()->json(['data' => $detail]);
    }

    /**
     * GET /api/magma/public/map-layers
     */
    public function mapLayers(): JsonResponse
    {
        return response()->json([
            'data' => $this->magmaPublicApi->mapLayers(),
        ]);
    }
}
