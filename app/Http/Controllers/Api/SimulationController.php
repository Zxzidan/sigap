<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Enums\VolcanoLevel;
use App\Http\Controllers\Controller;
use App\Http\Resources\VolcanoResource;
use App\Models\HazardEvent;
use App\Models\Volcano;
use App\Services\NotificationService;
use Database\Seeders\VolcanoSeeder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SimulationController extends Controller
{
    public function __construct(
        public NotificationService $notificationService,
    ) {}

    public function simulateLevel(Request $request): JsonResponse
    {
        $expectedToken = (string) config('magma.demo_token');
        $providedToken = (string) ($request->header('X-Demo-Token') ?: $request->input('token', ''));

        if ($expectedToken !== '' && ! hash_equals($expectedToken, $providedToken)) {
            return response()->json([
                'message' => 'Token simulasi tidak valid.',
            ], 403);
        }

        $validated = $request->validate([
            'volcano' => ['nullable', 'string', 'exists:volcanoes,slug'],
            'level' => ['required', 'integer', 'between:1,4'],
            'danger_radius_km' => ['nullable', 'numeric', 'min:1', 'max:30'],
        ]);

        $slug = (string) ($validated['volcano'] ?? 'semeru');
        $volcano = Volcano::where('slug', $slug)->firstOrFail();
        $previousLevel = $volcano->level;
        $newLevel = VolcanoLevel::from((int) $validated['level']);
        $radius = isset($validated['danger_radius_km'])
            ? (float) $validated['danger_radius_km']
            : match ($newLevel) {
                VolcanoLevel::Normal => 3.0,
                VolcanoLevel::Waspada => 8.0,
                VolcanoLevel::Siaga => 13.0,
                VolcanoLevel::Awas => 18.0,
            };

        $history = $volcano->status_history ?? [];
        array_unshift($history, [
            'level' => $newLevel->value,
            'label' => $newLevel->label(),
            'date' => now()->toDateString(),
            'note' => "[SIMULASI DEMO] Perubahan dari {$previousLevel->label()} ke {$newLevel->label()}",
        ]);

        $volcano->update([
            'level' => $newLevel,
            'danger_radius_km' => $radius,
            'vona_code' => match ($newLevel) {
                VolcanoLevel::Normal => 'GREEN',
                VolcanoLevel::Waspada => 'YELLOW',
                VolcanoLevel::Siaga => 'ORANGE',
                VolcanoLevel::Awas => 'RED',
            },
            'level_updated_at' => now(),
            'fetched_at' => now(),
            'is_simulated' => true,
            'status_history' => array_slice($history, 0, 8),
        ]);

        $dispatch = $this->notificationService->handleVolcanoLevelChanged(
            volcano: $volcano->fresh(),
            previousLevel: $previousLevel,
            newLevel: $newLevel,
            isSimulation: true,
        );

        return response()->json([
            'message' => 'Mode simulasi aktif.',
            'volcano' => new VolcanoResource($volcano->fresh()->load('evacuationPoints')),
            'notification' => [
                'title' => $dispatch['title'],
                'body' => $dispatch['body'],
                'matched_subscriptions' => $dispatch['matched_subscriptions'],
                'telegram_sent' => $dispatch['telegram_sent'],
            ],
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $expectedToken = (string) config('magma.demo_token');
        $providedToken = (string) ($request->header('X-Demo-Token') ?: $request->input('token', ''));

        if ($expectedToken !== '' && ! hash_equals($expectedToken, $providedToken)) {
            return response()->json(['message' => 'Token simulasi tidak valid.'], 403);
        }

        (new VolcanoSeeder)->run();

        return response()->json([
            'message' => 'Data simulasi telah direset ke kondisi baseline MAGMA.',
        ]);
    }

    public function events(): JsonResponse
    {
        $events = HazardEvent::orderByDesc('created_at')->limit(15)->get();

        return response()->json([
            'data' => $events,
        ]);
    }
}
