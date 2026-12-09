<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\VolcanoLevel;
use Database\Factories\VolcanoFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Volcano extends Model
{
    /** @use HasFactory<VolcanoFactory> */
    use HasFactory;

    protected $fillable = [
        'slug',
        'name',
        'province',
        'elevation_m',
        'lat',
        'lng',
        'level',
        'danger_radius_km',
        'vona_code',
        'level_updated_at',
        'report_text',
        'recommendations',
        'status_history',
        'source_url',
        'fetched_at',
        'is_simulated',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'lat' => 'float',
            'lng' => 'float',
            'level' => VolcanoLevel::class,
            'danger_radius_km' => 'float',
            'elevation_m' => 'integer',
            'level_updated_at' => 'datetime',
            'fetched_at' => 'datetime',
            'recommendations' => 'array',
            'status_history' => 'array',
            'is_simulated' => 'boolean',
        ];
    }

    /**
     * @return HasMany<EvacuationPoint, $this>
     */
    public function evacuationPoints(): HasMany
    {
        return $this->hasMany(EvacuationPoint::class);
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
