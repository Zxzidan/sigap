<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Earthquake;
use App\Models\Volcano;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommunityController extends Controller
{
    public function brief(Request $request): JsonResponse
    {
        $slug = (string) $request->query('volcano', 'semeru');
        $volcano = Volcano::with('evacuationPoints')->where('slug', $slug)->first()
            ?? Volcano::with('evacuationPoints')->orderByDesc('level')->first();

        $latestQuake = Earthquake::orderByDesc('occurred_at')->first();
        $time = now()->timezone('Asia/Jakarta')->format('d M Y, H.i').' WIB';

        if ($volcano === null) {
            return response()->json(['message' => 'Data wilayah belum tersedia.'], 404);
        }

        $simHeader = $volcano->is_simulated ? "⚠️ [MODE SIMULASI - BUKAN PERINGATAN RESMI]\n" : '';
        $shelters = $volcano->evacuationPoints->take(3)
            ->map(fn ($p): string => "• {$p->name} (Kap. {$p->capacity}, Telp: {$p->contact_phone})")
            ->implode("\n");

        $whatsappText = implode("\n", array_filter([
            "{$simHeader}📢 *RINGKASAN SITUASI WARGA — {$volcano->name}*",
            "Waktu: {$time}",
            "Status: *{$volcano->level->romanNumeral()} ({$volcano->level->label()})*",
            "Radius Terlarang PVMBG: {$volcano->danger_radius_km} km",
            '',
            '*Langkah Penting Warga:*',
            '1. Jauhi radius bahaya & aliran sungai yang berhulu di puncak.',
            '2. Siapkan tas siaga (obat rutin lansia/anak, masker, dokumen, air 3 hari).',
            '3. Pantau instruksi resmi BPBD setempat & jangan sebarkan hoaks.',
            $shelters !== '' ? "\n*Titik Evakuasi Terdekat:*\n{$shelters}" : null,
            $latestQuake !== null ? "\n*Gempa Terkini:* M{$latestQuake->magnitude} ({$latestQuake->region})" : null,
            '',
            "Sumber resmi: {$volcano->source_url}",
            'Dibagikan lewat Tangguh Bumi (lapisan aksi personal di atas data MAGMA PVMBG).',
        ]));

        return response()->json([
            'data' => [
                'volcano' => $volcano->name,
                'level' => $volcano->level->value,
                'level_label' => $volcano->level->label(),
                'is_simulated' => $volcano->is_simulated,
                'generated_at' => now()->toIso8601String(),
                'whatsapp_text' => $whatsappText,
                'whatsapp_share_url' => 'https://wa.me/?text='.rawurlencode($whatsappText),
            ],
        ]);
    }
}
