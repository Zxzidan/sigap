<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\EvacuationPointFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EvacuationPoint extends Model
{
    /** @use HasFactory<EvacuationPointFactory> */
    use HasFactory;

    protected $fillable = [
        'volcano_id',
        'name',
        'district',
        'address',
        'lat',
        'lng',
        'capacity',
        'facilities',
        'contact_phone',
        'source',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'lat' => 'float',
            'lng' => 'float',
            'capacity' => 'integer',
            'facilities' => 'array',
        ];
    }

    /**
     * @return BelongsTo<Volcano, $this>
     */
    public function volcano(): BelongsTo
    {
        return $this->belongsTo(Volcano::class);
    }
}
