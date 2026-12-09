<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\MagmaAdapterService;
use Illuminate\Console\Command;

class PollMagmaCommand extends Command
{
    protected $signature = 'magma:poll';

    protected $description = 'Ambil snapshot terbaru dari API MAGMA PVMBG dan deteksi perubahan level bahaya.';

    public function handle(MagmaAdapterService $adapter): int
    {
        $result = $adapter->sync();

        $this->info(sprintf(
            'MAGMA poll [%s]: %d gunung api, %d gempa, %d perubahan level (%d ms).',
            $result['source'],
            $result['volcanoes_synced'],
            $result['earthquakes_synced'],
            $result['level_changes'],
            $result['latency_ms'],
        ));

        if ($result['error'] !== null) {
            $this->warn('Fallback snapshot digunakan: '.$result['error']);
        }

        return self::SUCCESS;
    }
}
