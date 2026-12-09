<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Earthquake;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Earthquake
 */
class EarthquakeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'external_id' => $this->external_id,
            'time' => $this->occurred_at->toIso8601String(),
            'lat' => $this->lat,
            'lng' => $this->lng,
            'magnitude' => $this->magnitude,
            'depth_km' => $this->depth_km,
            'region' => $this->region,
            'tsunami_potential' => $this->tsunami_potential,
            'felt_report' => $this->felt_report,
            'source_url' => $this->source_url,
            'fetched_at' => $this->fetched_at?->toIso8601String(),
            'distance_km' => $this->when(isset($this->distance_km), fn () => $this->distance_km),
        ];
    }
}
