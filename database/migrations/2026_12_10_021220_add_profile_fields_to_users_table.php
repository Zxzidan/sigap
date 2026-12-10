<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'phone')) {
                $table->string('phone', 32)->nullable()->after('role');
            }
            if (! Schema::hasColumn('users', 'region')) {
                $table->string('region', 120)->nullable()->after('phone');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $columns = [];
            if (Schema::hasColumn('users', 'phone')) {
                $columns[] = 'phone';
            }
            if (Schema::hasColumn('users', 'region')) {
                $columns[] = 'region';
            }
            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
