<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hazard_events', function (Blueprint $table): void {
            $table->id();
            $table->string('hazard_type', 32);
            $table->string('subject_id', 64);
            $table->string('subject_name');
            $table->string('event_type', 32);
            $table->unsignedTinyInteger('previous_level')->nullable();
            $table->unsignedTinyInteger('new_level')->nullable();
            $table->boolean('is_simulation')->default(false);
            $table->json('payload')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hazard_events');
    }
};
