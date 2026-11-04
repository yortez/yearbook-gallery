<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('yearbook_layouts', 'status')) {
            Schema::table('yearbook_layouts', function (Blueprint $table) {
                $table->string('status', 24)->default('in_review')->index();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('yearbook_layouts', 'status')) {
            Schema::table('yearbook_layouts', function (Blueprint $table) {
                $table->dropColumn('status');
            });
        }
    }
};
