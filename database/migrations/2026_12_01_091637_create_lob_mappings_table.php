<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lob_mappings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lob_id')->constrained()->restrictOnDelete();
            $table->string('sheet', 20);
            $table->string('metric', 20);
            $table->string('source_value');

            $table->unique(['sheet', 'metric', 'source_value']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lob_mappings');
    }
};
