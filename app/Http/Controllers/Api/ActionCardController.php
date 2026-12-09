<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\RiskActionEngine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActionCardController extends Controller
{
    public function __construct(
        public RiskActionEngine $riskActionEngine,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'household' => ['nullable', 'array'],
            'household.members' => ['nullable', 'integer', 'min:1', 'max:30'],
            'household.elderly' => ['nullable', 'integer', 'min:0', 'max:20'],
            'household.children' => ['nullable', 'integer', 'min:0', 'max:20'],
            'household.disability' => ['nullable', 'boolean'],
            'household.pets' => ['nullable', 'boolean'],
            'household.vehicle' => ['nullable', 'string', 'in:none,motor,car'],
        ]);

        $lat = isset($validated['lat']) ? (float) $validated['lat'] : null;
        $lng = isset($validated['lng']) ? (float) $validated['lng'] : null;
        $household = is_array($validated['household'] ?? null) ? $validated['household'] : [];

        $card = $this->riskActionEngine->generate($lat, $lng, $household);

        return response()->json([
            'data' => $card,
        ]);
    }
}
