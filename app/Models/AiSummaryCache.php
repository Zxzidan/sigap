<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiSummaryCache extends Model
{
    protected $fillable = [
        'source_hash',
        'prompt_version',
        'source_text',
        'summary_text',
        'model_used',
        'validated',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'validated' => 'boolean',
        ];
    }
}
