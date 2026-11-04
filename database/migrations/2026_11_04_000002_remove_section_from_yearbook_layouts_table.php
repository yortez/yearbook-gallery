<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('yearbook_layouts', 'section')) {
            Schema::table('yearbook_layouts', function (Blueprint $table) {
                $table->dropColumn('section');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('yearbook_layouts', 'section')) {
            Schema::table('yearbook_layouts', function (Blueprint $table) {
                $table->string('section', 120)->default('');
            });
        }
    }
};