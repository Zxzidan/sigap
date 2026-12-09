<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\HazardType;
use Illuminate\Database\Eloquent\Model;

class HazardEvent extends Model
{
    protected $fillable = [
        'hazard_type',
        'subject_id',
        'subject_name',
        'event_type',
        'previous_level',
        'new_level',
        'is_simulation',
        'payload',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'hazard_type' => HazardType::class,
            'previous_level' => 'integer',
            'new_level' => 'integer',
            'is_simulation' => 'boolean',
            'payload' => 'array',
        ];
    }
}
