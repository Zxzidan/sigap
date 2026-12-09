<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\EvacuationPoint;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin EvacuationPoint
 */
class EvacuationPointResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'volcano_id' => $this->volcano_id,
            'volcano_slug' => $this->whenLoaded('volcano', fn (): ?string => $this->volcano?->slug),
            'name' => $this->name,
            'district' => $this->district,
            'address' => $this->address,
            'lat' => $this->lat,
            'lng' => $this->lng,
            'capacity' => $this->capacity,
            'facilities' => $this->facilities ?? [],
            'contact_phone' => $this->contact_phone,
            'source' => $this->source,
            'distance_km' => $this->when(isset($this->distance_km), fn () => $this->distance_km),
        ];
    }
}
