<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Volcano;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Volcano
 */
class VolcanoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->slug,
            'db_id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'province' => $this->province,
            'elevation_m' => $this->elevation_m,
            'lat' => $this->lat,
            'lng' => $this->lng,
            'level' => $this->level->value,
            'level_label' => $this->level->label(),
            'level_roman' => $this->level->romanNumeral(),
            'level_color' => $this->level->colorHex(),
            'danger_radius_km' => $this->danger_radius_km,
            'vona_code' => $this->vona_code,
            'level_updated_at' => $this->level_updated_at?->toIso8601String(),
            'report_text' => $this->report_text,
            'recommendations' => $this->recommendations ?? [],
            'status_history' => $this->status_history ?? [],
            'source_url' => $this->source_url,
            'fetched_at' => $this->fetched_at?->toIso8601String(),
            'is_simulated' => $this->is_simulated,
            'distance_km' => $this->when(isset($this->distance_km), fn () => $this->distance_km),
            'evacuation_points' => EvacuationPointResource::collection($this->whenLoaded('evacuationPoints')),
        ];
    }
}
