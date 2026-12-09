<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TelegramBotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class TelegramWebhookController extends Controller
{
    public function __construct(
        public TelegramBotService $telegramBotService,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $secret = (string) config('magma.telegram.webhook_secret', '');
        if ($secret !== '' && ! hash_equals($secret, (string) $request->header('X-Telegram-Bot-Api-Secret-Token', ''))) {
            return response()->json(['message' => 'Unauthorized webhook'], 403);
        }

        $result = $this->telegramBotService->handleUpdate($request->all());
        $botToken = (string) config('magma.telegram.bot_token', '');
        $sent = false;

        if ($botToken !== '' && $result['chat_id'] !== null) {
            try {
                Http::timeout(5)->post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                    'chat_id' => $result['chat_id'],
                    'text' => $result['reply_text'],
                    'parse_mode' => 'Markdown',
                ]);
                $sent = true;
            } catch (Throwable $exception) {
                Log::warning('Failed to send Telegram reply.', ['error' => $exception->getMessage()]);
            }
        }

        return response()->json([
            'ok' => true,
            'command' => $result['command'],
            'reply_text' => $result['reply_text'],
            'sent_to_telegram' => $sent,
        ]);
    }
}
