<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiSummaryCache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class AiSummaryService
{
    private const SYSTEM_PROMPT = 'Ringkas teks laporan PVMBG/MAGMA berikut dalam bahasa Indonesia sederhana (maksimal 120 kata) agar dipahami masyarakat awam. Jangan menambah fakta, angka, nama tempat, atau instruksi keselamatan yang tidak ada di teks sumber. Bila ada hal yang tidak jelas, katakan tidak jelas.';

    /**
     * Summarize technical PVMBG/VONA text with strict factual guardrails and DB caching.
     *
     * @return array{summary: string, cached: bool, validated: bool, model: string, badge: string, fallback_used: bool}
     */
    public function summarize(string $sourceText): array
    {
        $cleanSource = trim(preg_replace('/\s+/', ' ', $sourceText) ?? $sourceText);
        $promptVersion = (string) config('magma.ai.prompt_version', 'v1.0-id-strict');
        $hash = hash('sha256', $promptVersion.'|'.$cleanSource);

        $cached = AiSummaryCache::where('source_hash', $hash)->first();
        if ($cached !== null) {
            return [
                'summary' => $cached->summary_text,
                'cached' => true,
                'validated' => $cached->validated,
                'model' => $cached->model_used,
                'badge' => 'Ringkasan otomatis. Rujukan resmi: MAGMA.',
                'fallback_used' => ! $cached->validated,
            ];
        }

        $apiUrl = (string) config('magma.ai.provider_url', '');
        $apiKey = (string) config('magma.ai.api_key', '');
        $model = (string) config('magma.ai.model', 'gpt-4o-mini');

        $summary = null;
        $usedModel = 'rule-simplifier-v1';
        $validated = true;
        $fallbackUsed = false;

        if ($apiUrl !== '' && $apiKey !== '') {
            try {
                $response = Http::timeout(8)
                    ->withToken($apiKey)
                    ->acceptJson()
                    ->post($apiUrl, [
                        'model' => $model,
                        'temperature' => 0.1,
                        'max_tokens' => 220,
                        'messages' => [
                            ['role' => 'system', 'content' => self::SYSTEM_PROMPT],
                            ['role' => 'user', 'content' => $cleanSource],
                        ],
                    ]);

                if ($response->successful()) {
                    $candidate = trim((string) data_get($response->json(), 'choices.0.message.content', ''));
                    if ($candidate !== '' && $this->passesNumericGuardrail($cleanSource, $candidate)) {
                        $summary = $candidate;
                        $usedModel = $model;
                    } else {
                        Log::warning('AI summary failed numeric guardrail; falling back to source-grounded simplifier.');
                        $validated = false;
                        $fallbackUsed = true;
                    }
                }
            } catch (Throwable $exception) {
                Log::warning('AI summary API call failed; using deterministic plain-language fallback.', [
                    'error' => $exception->getMessage(),
                ]);
                $fallbackUsed = true;
            }
        }

        if ($summary === null) {
            $summary = $this->deterministicPlainSummary($cleanSource);
            $validated = $this->passesNumericGuardrail($cleanSource, $summary);
        }

        AiSummaryCache::create([
            'source_hash' => $hash,
            'prompt_version' => $promptVersion,
            'source_text' => $cleanSource,
            'summary_text' => $summary,
            'model_used' => $usedModel,
            'validated' => $validated,
        ]);

        return [
            'summary' => $summary,
            'cached' => false,
            'validated' => $validated,
            'model' => $usedModel,
            'badge' => 'Ringkasan otomatis. Rujukan resmi: MAGMA.',
            'fallback_used' => $fallbackUsed,
        ];
    }

    /**
     * Guardrail check: every number appearing in the summary must exist in the source text.
     */
    public function passesNumericGuardrail(string $sourceText, string $summaryText): bool
    {
        preg_match_all('/\d+(?:[.,]\d+)?/', $summaryText, $summaryNumbers);
        if (empty($summaryNumbers[0])) {
            return true;
        }

        $normalizedSource = str_replace(',', '.', $sourceText);
        foreach ($summaryNumbers[0] as $number) {
            $normalizedNum = str_replace(',', '.', $number);
            if (! str_contains($normalizedSource, $normalizedNum) && ! str_contains($sourceText, $number)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Source-grounded plain Indonesian simplifier when external LLM is unconfigured or fails.
     * Never fabricates numbers or locations.
     */
    private function deterministicPlainSummary(string $sourceText): string
    {
        $replacements = [
            'amplitudo' => 'kekuatan getaran (amplitudo)',
            'solfatara' => 'gas belerang',
            'erupsi freatik' => 'letusan uap air tiba-tiba (freatik)',
            'awan panas guguran' => 'awan panas meluncur cepat',
            'VONA' => 'peringatan abu penerbangan (VONA)',
            'tremor menerus' => 'getaran gunung terus-menerus',
        ];

        $sentences = preg_split('/(?<=[.!?])\s+/', $sourceText) ?: [$sourceText];
        $selected = array_slice($sentences, 0, 3);
        $plain = implode(' ', $selected);

        foreach ($replacements as $jargon => $friendly) {
            if (stripos($plain, $jargon) !== false && stripos($plain, $friendly) === false) {
                $plain = (string) preg_replace('/\b'.preg_quote($jargon, '/').'\b/i', $friendly, $plain, 1);
            }
        }

        $words = preg_split('/\s+/', trim($plain)) ?: [];
        if (count($words) > 110) {
            $plain = implode(' ', array_slice($words, 0, 110)).'…';
        }

        return $plain;
    }
}
