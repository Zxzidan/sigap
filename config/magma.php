<?php

declare(strict_types=1);

return [
    'base_url' => env('MAGMA_API_BASE_URL', ''),
    'api_key' => env('MAGMA_API_KEY', ''),
    'timeout_seconds' => (int) env('MAGMA_API_TIMEOUT', 8),
    'demo_token' => env('DEMO_SIMULATION_TOKEN', 'tangguh-bumi-demo-2026'),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'ai' => [
        'provider_url' => env('LLM_API_URL', ''),
        'api_key' => env('LLM_API_KEY', ''),
        'model' => env('LLM_MODEL', 'gpt-4o-mini'),
        'prompt_version' => 'v1.0-id-strict',
    ],
    'telegram' => [
        'bot_token' => env('TELEGRAM_BOT_TOKEN', ''),
        'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET', ''),
    ],
    'vapid' => [
        'public_key' => env('VAPID_PUBLIC_KEY', ''),
        'private_key' => env('VAPID_PRIVATE_KEY', ''),
        'subject' => env('VAPID_SUBJECT', 'mailto:tim@tangguhbumi.id'),
    ],
];
