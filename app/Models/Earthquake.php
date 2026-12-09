<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\EarthquakeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Earthquake extends Model
{
    /** @use HasFactory<EarthquakeFactory> */
    use HasFactory;

    protected $fillable = [
        'external_id',
        'occurred_at',
        'lat',
        'lng',
        'magnitude',
        'depth_km',
        'region',
        'tsunami_potential',
        'felt_report',
        'source_url',
        'fetched_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'occurred_at' => 'datetime',
            'fetched_at' => 'datetime',
            'lat' => 'float',
            'lng' => 'float',
            'magnitude' => 'float',
            'depth_km' => 'float',
            'tsunami_potential' => 'boolean',
        ];
    }
}
