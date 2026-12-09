<?php

declare(strict_types=1);

namespace App\Enums;

enum VolcanoLevel: int
{
    case Normal = 1;
    case Waspada = 2;
    case Siaga = 3;
    case Awas = 4;

    public function label(): string
    {
        return match ($this) {
            self::Normal => 'Normal',
            self::Waspada => 'Waspada',
            self::Siaga => 'Siaga',
            self::Awas => 'Awas',
        };
    }

    public function romanNumeral(): string
    {
        return match ($this) {
            self::Normal => 'Level I',
            self::Waspada => 'Level II',
            self::Siaga => 'Level III',
            self::Awas => 'Level IV',
        };
    }

    public function colorHex(): string
    {
        return match ($this) {
            self::Normal => '#2E7D32',
            self::Waspada => '#F9A825',
            self::Siaga => '#EF6C00',
            self::Awas => '#C62828',
        };
    }

    public function defaultDangerRadiusKm(): float
    {
        return match ($this) {
            self::Normal => 1.5,
            self::Waspada => 3.0,
            self::Siaga => 8.0,
            self::Awas => 15.0,
        };
    }
}
