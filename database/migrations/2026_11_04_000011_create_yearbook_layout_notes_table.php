<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('yearbook_layout_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('yearbook_layout_id')->constrained()->cascadeOnDelete();
            $table->string('client_name', 120)->nullable();
            $table->text('note');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('yearbook_layout_notes');
    }
};
