<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\PushSubscriptionFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PushSubscription extends Model
{
    /** @use HasFactory<PushSubscriptionFactory> */
    use HasFactory;

    use HasUuids;

    protected $fillable = [
        'endpoint',
        'endpoint_hash',
        'keys',
        'area_geohash',
        'volcano_ids',
        'hazards',
        'min_magnitude',
        'quiet_hours',
        'telegram_chat_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'keys' => 'array',
            'volcano_ids' => 'array',
            'hazards' => 'array',
            'min_magnitude' => 'float',
            'quiet_hours' => 'array',
        ];
    }
}
