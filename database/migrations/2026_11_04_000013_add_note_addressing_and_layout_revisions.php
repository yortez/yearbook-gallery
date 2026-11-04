<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('yearbook_layout_notes', function (Blueprint $table) {
            $table->timestamp('addressed_at')->nullable();
        });

        Schema::create('yearbook_layout_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('yearbook_layout_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('revision_number');
            $table->string('file_path');
            $table->string('original_filename');
            $table->unsignedBigInteger('file_size');
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['yearbook_layout_id', 'revision_number']);
        });

        DB::table('yearbook_layouts')
            ->orderBy('id')
            ->chunkById(100, function ($layouts): void {
                foreach ($layouts as $layout) {
                    DB::table('yearbook_layout_revisions')->insert([
                        'yearbook_layout_id' => $layout->id,
                        'revision_number' => 1,
                        'file_path' => $layout->file_path,
                        'original_filename' => $layout->original_filename,
                        'file_size' => $layout->file_size,
                        'uploaded_by' => $layout->user_id,
                        'created_at' => $layout->created_at,
                        'updated_at' => $layout->updated_at,
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('yearbook_layout_revisions');

        Schema::table('yearbook_layout_notes', function (Blueprint $table) {
            $table->dropColumn('addressed_at');
        });
    }
};
