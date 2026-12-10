<?php

use App\Http\Controllers\Api\ActionCardController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommunityController;
use App\Http\Controllers\Api\EarthquakeController;
use App\Http\Controllers\Api\EvacuationPointController;
use App\Http\Controllers\Api\HazardController;
use App\Http\Controllers\Api\MagmaPrivateController;
use App\Http\Controllers\Api\MagmaPublicController;
use App\Http\Controllers\Api\PushSubscriptionController;
use App\Http\Controllers\Api\SimulationController;
use App\Http\Controllers\Api\SummaryController;
use App\Http\Controllers\Api\TelegramWebhookController;
use App\Http\Controllers\Api\VolcanoController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:120,1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'app' => 'SIGAP API',
        'timestamp' => now()->toIso8601String(),
    ]))->name('api.health');

    Route::get('/hazards', [HazardController::class, 'index'])->name('api.hazards.index');
    Route::get('/volcanoes', [VolcanoController::class, 'index'])->name('api.volcanoes.index');
    Route::get('/volcanoes/{volcano}', [VolcanoController::class, 'show'])->name('api.volcanoes.show');
    Route::get('/earthquakes', [EarthquakeController::class, 'index'])->name('api.earthquakes.index');
    Route::get('/earthquakes/{earthquake}', [EarthquakeController::class, 'show'])->name('api.earthquakes.show');
    Route::get('/evacuation-points', [EvacuationPointController::class, 'index'])->name('api.evacuation-points.index');

    Route::prefix('magma/public')->group(function (): void {
        Route::get('/location-awareness', [MagmaPublicController::class, 'locationAwareness'])->name('api.magma.public.location');
        Route::get('/cap-feed', [MagmaPublicController::class, 'capFeed'])->name('api.magma.public.cap-feed');
        Route::get('/cap/vona/volcano/{smithsonianId}', [MagmaPublicController::class, 'latestVonaByVolcano'])->name('api.magma.public.vona-volcano');
        Route::get('/cap/{type}/{identifier}', [MagmaPublicController::class, 'capDetail'])->name('api.magma.public.cap-detail');
        Route::get('/map-layers', [MagmaPublicController::class, 'mapLayers'])->name('api.magma.public.map-layers');
    });

    Route::prefix('magma/v2')->group(function (): void {
        Route::get('/dashboard', [MagmaPrivateController::class, 'dashboard'])->name('api.magma.v2.dashboard');
        Route::get('/ground-movements', [MagmaPrivateController::class, 'groundMovements'])->name('api.magma.v2.ground-movements');
        Route::get('/press-releases', [MagmaPrivateController::class, 'pressReleases'])->name('api.magma.v2.press-releases');
    });

    Route::post('/action-card', [ActionCardController::class, 'store'])->name('api.action-card.store');
    Route::post('/push/subscribe', [PushSubscriptionController::class, 'store'])->name('api.push.subscribe');
    Route::delete('/push/subscribe/{id}', [PushSubscriptionController::class, 'destroy'])->name('api.push.unsubscribe');

    Route::post('/summary', [SummaryController::class, 'store'])
        ->middleware('throttle:30,1')
        ->name('api.summary.store');

    Route::get('/community/brief', [CommunityController::class, 'brief'])->name('api.community.brief');
    Route::post('/bot/telegram', [TelegramWebhookController::class, 'handle'])->name('api.bot.telegram');

    Route::prefix('auth')->middleware('throttle:20,1')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register'])->name('api.auth.register');
        Route::post('/login', [AuthController::class, 'login'])->name('api.auth.login');
        Route::get('/me', [AuthController::class, 'me'])->name('api.auth.me');
        Route::put('/profile', [AuthController::class, 'updateProfile'])->name('api.auth.profile.update');
        Route::put('/password', [AuthController::class, 'updatePassword'])->name('api.auth.password.update');
        Route::post('/logout', [AuthController::class, 'logout'])->name('api.auth.logout');
    });

    Route::prefix('demo')->middleware('throttle:30,1')->group(function (): void {
        Route::post('/simulate-level', [SimulationController::class, 'simulateLevel'])->name('api.demo.simulate');
        Route::post('/reset', [SimulationController::class, 'reset'])->name('api.demo.reset');
        Route::get('/events', [SimulationController::class, 'events'])->name('api.demo.events');
    });
});
