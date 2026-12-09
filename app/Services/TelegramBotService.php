<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Earthquake;
use App\Models\PushSubscription;
use App\Models\Volcano;
use Illuminate\Support\Str;

class TelegramBotService
{
    public function __construct(
        public RiskActionEngine $riskActionEngine,
    ) {}

    /**
     * Process Telegram webhook commands: /status <gunung>, /gempa, /langganan <gunung>, /start.
     *
     * @param  array<string, mixed>  $update
     * @return array{chat_id: ?string, reply_text: string, command: string}
     */
    public function handleUpdate(array $update): array
    {
        $chatId = isset($update['message']['chat']['id']) ? (string) $update['message']['chat']['id'] : null;
        $text = trim((string) data_get($update, 'message.text', ''));

        if ($text === '') {
            return [
                'chat_id' => $chatId,
                'command' => 'unknown',
                'reply_text' => 'Ketik /status semeru, /gempa, atau /langganan semeru untuk memulai.',
            ];
        }

        $parts = preg_split('/\s+/', $text, 2) ?: [$text];
        $command = strtolower($parts[0]);
        $argument = trim($parts[1] ?? '');

        return match (true) {
            str_starts_with($command, '/status') => [
                'chat_id' => $chatId,
                'command' => 'status',
                'reply_text' => $this->handleStatusCommand($argument),
            ],
            str_starts_with($command, '/gempa') => [
                'chat_id' => $chatId,
                'command' => 'gempa',
                'reply_text' => $this->handleEarthquakeCommand(),
            ],
            str_starts_with($command, '/langganan') => [
                'chat_id' => $chatId,
                'command' => 'langganan',
                'reply_text' => $this->handleSubscribeCommand($chatId, $argument),
            ],
            default => [
                'chat_id' => $chatId,
                'command' => 'help',
                'reply_text' => $this->helpText(),
            ],
        };
    }

    private function handleStatusCommand(string $query): string
    {
        $slug = Str::slug($query !== '' ? $query : 'semeru');
        $volcano = Volcano::where('slug', $slug)
            ->orWhere('name', 'like', '%'.$query.'%')
            ->first();

        if ($volcano === null) {
            $available = Volcano::pluck('slug')->implode(', ');

            return "Gunung api '{$query}' belum ditemukan.\nCoba: /status semeru\nTersedia: {$available}";
        }

        $card = $this->riskActionEngine->generate($volcano->lat + 0.14, $volcano->lng + 0.14);
        $actions = array_slice($card['actions'] ?? [], 0, 2);
        $simPrefix = $volcano->is_simulated ? "[MODE SIMULASI]\n" : '';
        $updated = ($volcano->fetched_at ?? now())->timezone('Asia/Jakarta')->format('H.i').' WIB';
        $appUrl = rtrim((string) config('magma.frontend_url'), '/').'/gunung/'.$volcano->slug;

        $lines = [
            "{$simPrefix}*{$volcano->name}* — {$volcano->level->romanNumeral()} ({$volcano->level->label()})",
            "Radius rekomendasi PVMBG: {$volcano->danger_radius_km} km",
            '',
            '*Tindakan cepat:*',
            '1. '.($actions[0] ?? 'Hindari area terlarang sesuai rekomendasi PVMBG.'),
            '2. '.($actions[1] ?? 'Siapkan tas siaga dan pantau informasi BPBD setempat.'),
            '',
            "Buka di Tangguh Bumi: {$appUrl}",
            "Sumber: MAGMA Indonesia · PVMBG ({$updated})",
        ];

        return implode("\n", $lines);
    }

    private function handleEarthquakeCommand(): string
    {
        $quakes = Earthquake::orderByDesc('occurred_at')->limit(3)->get();
        if ($quakes->isEmpty()) {
            return 'Belum ada data gempa terbaru tersimpan.';
        }

        $lines = ['*Gempa Terkini (MAGMA / BMKG)*'];
        foreach ($quakes as $quake) {
            $time = $quake->occurred_at->timezone('Asia/Jakarta')->format('d/m H.i').' WIB';
            $tsunami = $quake->tsunami_potential ? ' • POTENSI TSUNAMI' : '';
            $lines[] = "• M{$quake->magnitude} | Kedalaman {$quake->depth_km} km | {$quake->region} ({$time}){$tsunami}";
        }
        $lines[] = '';
        $lines[] = 'Panduan gempa: Merunduk, Berlindung, Bertahan. Buka: '.config('magma.frontend_url');

        return implode("\n", $lines);
    }

    private function handleSubscribeCommand(?string $chatId, string $query): string
    {
        $slug = Str::slug($query !== '' ? $query : 'semeru');
        $volcano = Volcano::where('slug', $slug)->first();

        if ($volcano === null) {
            return "Gunung '{$query}' tidak ditemukan. Contoh: /langganan semeru";
        }

        if ($chatId !== null) {
            $sub = PushSubscription::firstOrCreate(
                ['telegram_chat_id' => $chatId],
                [
                    'area_geohash' => 'qw3x8',
                    'volcano_ids' => [$volcano->slug],
                    'hazards' => ['VOLCANO', 'EARTHQUAKE'],
                    'min_magnitude' => 4.5,
                ]
            );

            $ids = array_values(array_unique(array_merge($sub->volcano_ids ?? [], [$volcano->slug])));
            $sub->update(['volcano_ids' => $ids]);
        }

        return "Berhasil berlangganan peringatan *{$volcano->name}*.\nAnda akan menerima pesan otomatis bila level aktivitas berubah.\nStatus saat ini: {$volcano->level->romanNumeral()} ({$volcano->level->label()}).";
    }

    private function helpText(): string
    {
        return implode("\n", [
            '*Tangguh Bumi Bot* — Dari data teknis, jadi langkah nyata.',
            '',
            'Perintah tersedia:',
            '• /status semeru — Cek level & 2 tindakan cepat',
            '• /gempa — 3 gempa bumi terkini',
            '• /langganan semeru — Terima peringatan otomatis saat level naik',
            '',
            'Aplikasi web: '.config('magma.frontend_url'),
        ]);
    }
}
