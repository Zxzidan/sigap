<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\MagmaPrivateApiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MagmaPrivateController extends Controller
{
    public function __construct(
        public MagmaPrivateApiService $privateApi,
    ) {}

    /**
     * GET /api/magma/v2/dashboard?period=7
     */
    public function dashboard(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'period' => ['nullable', 'integer', 'min:1', 'max:30'],
        ]);

        $period = isset($validated['period']) ? (int) $validated['period'] : 7;

        return response()->json([
            'data' => $this->privateApi->dashboardSummary($period),
        ]);
    }

    /**
     * GET /api/magma/v2/ground-movements?limit=10
     */
    public function groundMovements(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'limit' => ['nullable', 'integer', 'min:1', 'max:30'],
        ]);

        $limit = isset($validated['limit']) ? (int) $validated['limit'] : 10;

        return response()->json([
            'data' => $this->privateApi->groundMovements($limit),
            'meta' => [
                'available' => $this->privateApi->isConfigured(),
                'source' => 'MAGMA Private API v2 · PVMBG',
            ],
        ]);
    }

    /**
     * GET /api/magma/v2/press-releases?limit=6
     */
    public function pressReleases(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'limit' => ['nullable', 'integer', 'min:1', 'max:20'],
        ]);

        $limit = isset($validated['limit']) ? (int) $validated['limit'] : 6;

        return response()->json([
            'data' => $this->privateApi->pressReleases($limit),
            'meta' => [
                'available' => $this->privateApi->isConfigured(),
                'source' => 'MAGMA Private API v2 · PVMBG',
            ],
        ]);
    }
}
