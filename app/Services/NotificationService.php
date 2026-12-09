<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\HazardType;
use App\Enums\VolcanoLevel;
use App\Models\HazardEvent;
use App\Models\PushSubscription;
use App\Models\Volcano;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class NotificationService
{
    /**
     * Record LEVEL_CHANGED event and prepare/dispatch alerts to subscribed users.
     * Level 4 (Awas) bypasses quiet hours (FR-NOTIF-06).
     *
     * @return array{event: HazardEvent, title: string, body: string, matched_subscriptions: int, telegram_sent: int}
     */
    public function handleVolcanoLevelChanged(
        Volcano $volcano,
        VolcanoLevel $previousLevel,
        VolcanoLevel $newLevel,
        bool $isSimulation = false,
    ): array {
        [$title, $body] = $this->buildNotificationMicrocopy($volcano, $previousLevel, $newLevel, $isSimulation);

        $event = HazardEvent::create([
            'hazard_type' => HazardType::Volcano,
            'subject_id' => $volcano->slug,
            'subject_name' => $volcano->name,
            'event_type' => 'LEVEL_CHANGED',
            'previous_level' => $previousLevel->value,
            'new_level' => $newLevel->value,
            'is_simulation' => $isSimulation,
            'payload' => [
                'title' => $title,
                'body' => $body,
                'url' => '/?focus='.$volcano->slug,
            ],
        ]);

        $subscriptions = PushSubscription::all()->filter(function (PushSubscription $sub) use ($volcano, $newLevel): bool {
            $volcanoIds = $sub->volcano_ids ?? [];
            $watchesVolcano = empty($volcanoIds) || in_array($volcano->slug, $volcanoIds, true);
            if (! $watchesVolcano) {
                return false;
            }

            if ($newLevel === VolcanoLevel::Awas) {
                return true;
            }

            return ! $this->isWithinQuietHours($sub->quiet_hours);
        });

        $telegramSent = 0;
        $botToken = (string) config('magma.telegram.bot_token', '');

        foreach ($subscriptions as $subscription) {
            if ($subscription->telegram_chat_id !== null && $botToken !== '') {
                try {
                    Http::timeout(5)->post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                        'chat_id' => $subscription->telegram_chat_id,
                        'text' => "*{$title}*\n{$body}\n\nBuka panduan personal: ".config('magma.frontend_url'),
                        'parse_mode' => 'Markdown',
                    ]);
                    $telegramSent++;
                } catch (Throwable $exception) {
                    Log::warning('Telegram push delivery failed.', ['error' => $exception->getMessage()]);
                }
            }
        }

        return [
            'event' => $event,
            'title' => $title,
            'body' => $body,
            'matched_subscriptions' => $subscriptions->count(),
            'telegram_sent' => $telegramSent,
        ];
    }

    /**
     * Exact microcopy from UIUX_FLOW.md section 4.
     *
     * @return array{0: string, 1: string}
     */
    public function buildNotificationMicrocopy(
        Volcano $volcano,
        VolcanoLevel $previousLevel,
        VolcanoLevel $newLevel,
        bool $isSimulation,
    ): array {
        $shortName = str_replace('Gunung ', 'G. ', $volcano->name);
        $isDowngrade = $newLevel->value < $previousLevel->value;

        if ($isDowngrade) {
            $title = "{$shortName} turun ke {$newLevel->label()}";
            $body = 'Tetap ikuti arahan resmi.';
        } else {
            [$title, $body] = match ($newLevel) {
                VolcanoLevel::Waspada => ["{$shortName}: Waspada", 'Hindari area terlarang. Ketuk untuk panduan.'],
                VolcanoLevel::Siaga => ["{$shortName}: Siaga", 'Bersiap evakuasi. Cek tas siaga Anda.'],
                VolcanoLevel::Awas => ["{$shortName}: AWAS", 'Ikuti arahan evakuasi BPBD. Ketuk untuk rute.'],
                VolcanoLevel::Normal => ["{$shortName}: Normal", 'Status kembali normal. Tetap siaga.'],
            };
        }

        if ($isSimulation) {
            $title = '[SIMULASI] '.$title;
            $body = 'Ini uji coba, bukan peringatan resmi. '.$body;
        }

        return [$title, $body];
    }

    /**
     * @param  array<int, string>|null  $quietHours
     */
    private function isWithinQuietHours(?array $quietHours): bool
    {
        if (! is_array($quietHours) || count($quietHours) !== 2) {
            return false;
        }

        $nowTime = now()->format('H:i');
        [$start, $end] = $quietHours;

        if ($start <= $end) {
            return $nowTime >= $start && $nowTime <= $end;
        }

        return $nowTime >= $start || $nowTime <= $end;
    }
}
