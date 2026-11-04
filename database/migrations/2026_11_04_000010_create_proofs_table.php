<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proofs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 120);
            $table->unsignedSmallInteger('school_year');
            $table->string('section', 120);
            $table->string('revision', 20)->nullable();
            $table->string('status', 20)->default('in_review');
            $table->unsignedTinyInteger('checked_items')->default(0);
            $table->unsignedSmallInteger('open_issues')->default(0);
            $table->string('file_path');
            $table->string('original_filename');
            $table->unsignedBigInteger('file_size');
            $table->timestamps();

            $table->index(['user_id', 'school_year']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proofs');
    }
};
