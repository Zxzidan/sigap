<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('push_subscriptions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->text('endpoint')->nullable();
            $table->string('endpoint_hash', 64)->nullable()->unique();
            $table->json('keys')->nullable();
            $table->string('area_geohash', 12)->index();
            $table->json('volcano_ids')->nullable();
            $table->json('hazards')->nullable();
            $table->decimal('min_magnitude', 3, 1)->default(4.5);
            $table->json('quiet_hours')->nullable();
            $table->string('telegram_chat_id', 64)->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_subscriptions');
    }
};
