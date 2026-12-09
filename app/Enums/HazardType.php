<?php

declare(strict_types=1);

namespace App\Enums;

enum HazardType: string
{
    case Volcano = 'VOLCANO';
    case Earthquake = 'EARTHQUAKE';
    case Tsunami = 'TSUNAMI';
    case Landslide = 'LANDSLIDE';

    public function label(): string
    {
        return match ($this) {
            self::Volcano => 'Gunung Api',
            self::Earthquake => 'Gempa Bumi',
            self::Tsunami => 'Tsunami',
            self::Landslide => 'Gerakan Tanah',
        };
    }
}
