<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evacuation_points', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('volcano_id')->nullable()->constrained('volcanoes')->cascadeOnDelete();
            $table->string('name');
            $table->string('district');
            $table->string('address');
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->unsignedInteger('capacity')->default(0);
            $table->json('facilities')->nullable();
            $table->string('contact_phone', 40)->nullable();
            $table->string('source')->default('BPBD / Data Kurasi Demo');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evacuation_points');
    }
};
