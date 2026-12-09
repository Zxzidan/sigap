<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AiSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SummaryController extends Controller
{
    public function __construct(
        public AiSummaryService $aiSummaryService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'min:10', 'max:5000'],
        ]);

        $result = $this->aiSummaryService->summarize((string) $validated['text']);

        return response()->json([
            'data' => $result,
        ]);
    }
}
