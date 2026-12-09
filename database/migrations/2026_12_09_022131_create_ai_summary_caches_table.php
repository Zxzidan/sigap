<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_summary_caches', function (Blueprint $table): void {
            $table->id();
            $table->string('source_hash', 64)->unique();
            $table->string('prompt_version', 32);
            $table->text('source_text');
            $table->text('summary_text');
            $table->string('model_used', 64);
            $table->boolean('validated')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_summary_caches');
    }
};
