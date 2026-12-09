<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('volcanoes', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('province');
            $table->unsignedInteger('elevation_m')->nullable();
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->unsignedTinyInteger('level')->default(1)->index();
            $table->decimal('danger_radius_km', 5, 2)->default(3.00);
            $table->string('vona_code', 16)->nullable();
            $table->timestamp('level_updated_at')->nullable();
            $table->text('report_text')->nullable();
            $table->json('recommendations')->nullable();
            $table->json('status_history')->nullable();
            $table->string('source_url');
            $table->timestamp('fetched_at')->nullable();
            $table->boolean('is_simulated')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('volcanoes');
    }
};
