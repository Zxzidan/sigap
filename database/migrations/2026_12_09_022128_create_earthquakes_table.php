<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('earthquakes', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id')->unique();
            $table->timestamp('occurred_at')->index();
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->decimal('magnitude', 4, 2)->index();
            $table->decimal('depth_km', 6, 2);
            $table->string('region');
            $table->boolean('tsunami_potential')->default(false);
            $table->string('felt_report')->nullable();
            $table->string('source_url');
            $table->timestamp('fetched_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('earthquakes');
    }
};
