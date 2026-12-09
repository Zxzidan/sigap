<?php

declare(strict_types=1);

namespace App\Services;

class GeoService
{
    private const EARTH_RADIUS_KM = 6371.0;

    private const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

    public function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round(self::EARTH_RADIUS_KM * $c, 1);
    }

    /**
     * Encode latitude/longitude into a low-precision geohash (default 5 chars ≈ ±2.4 km)
     * so server subscriptions preserve user privacy (NFR-07).
     */
    public function encodeGeohash(float $lat, float $lng, int $precision = 5): string
    {
        $latRange = [-90.0, 90.0];
        $lngRange = [-180.0, 180.0];
        $isEven = true;
        $bit = 0;
        $ch = 0;
        $geohash = '';
        $bits = [16, 8, 4, 2, 1];

        while (strlen($geohash) < $precision) {
            if ($isEven) {
                $mid = ($lngRange[0] + $lngRange[1]) / 2;
                if ($lng >= $mid) {
                    $ch |= $bits[$bit];
                    $lngRange[0] = $mid;
                } else {
                    $lngRange[1] = $mid;
                }
            } else {
                $mid = ($latRange[0] + $latRange[1]) / 2;
                if ($lat >= $mid) {
                    $ch |= $bits[$bit];
                    $latRange[0] = $mid;
                } else {
                    $latRange[1] = $mid;
                }
            }

            $isEven = ! $isEven;
            if ($bit < 4) {
                $bit++;
            } else {
                $geohash .= self::BASE32[$ch];
                $bit = 0;
                $ch = 0;
            }
        }

        return $geohash;
    }

    public function compassDirection(float $fromLat, float $fromLng, float $toLat, float $toLng): string
    {
        $dLng = deg2rad($toLng - $fromLng);
        $y = sin($dLng) * cos(deg2rad($toLat));
        $x = cos(deg2rad($fromLat)) * sin(deg2rad($toLat))
            - sin(deg2rad($fromLat)) * cos(deg2rad($toLat)) * cos($dLng);

        $bearing = (rad2deg(atan2($y, $x)) + 360) % 360;
        $directions = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
        $index = (int) round($bearing / 45) % 8;

        return $directions[$index];
    }
}
