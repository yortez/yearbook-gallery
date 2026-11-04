<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('yearbook_layout_notes', function (Blueprint $table) {
            $table->foreignId('addressed_in_revision_id')
                ->nullable()
                ->constrained('yearbook_layout_revisions')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('yearbook_layout_notes', function (Blueprint $table) {
            $table->dropConstrainedForeignId('addressed_in_revision_id');
        });
    }
};
