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
        Schema::create('master_finances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('import_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('row_number');
            $table->unsignedSmallInteger('tahun');
            $table->string('list');
            $table->decimal('target_yearly', 28, 10)->nullable();
            $table->decimal('januari_target', 28, 10)->nullable();
            $table->decimal('januari_actual', 28, 10)->nullable();
            $table->decimal('januari_ach_mtd', 28, 10)->nullable();
            $table->decimal('februari_target', 28, 10)->nullable();
            $table->decimal('februari_actual', 28, 10)->nullable();
            $table->decimal('februari_ach_mtd', 28, 10)->nullable();
            $table->decimal('maret_target', 28, 10)->nullable();
            $table->decimal('maret_actual', 28, 10)->nullable();
            $table->decimal('maret_ach_mtd', 28, 10)->nullable();
            $table->decimal('april_target', 28, 10)->nullable();
            $table->decimal('april_actual', 28, 10)->nullable();
            $table->decimal('april_ach_mtd', 28, 10)->nullable();
            $table->decimal('mei_target', 28, 10)->nullable();
            $table->decimal('mei_actual', 28, 10)->nullable();
            $table->decimal('mei_ach_mtd', 28, 10)->nullable();
            $table->decimal('juni_target', 28, 10)->nullable();
            $table->decimal('juni_actual', 28, 10)->nullable();
            $table->decimal('juni_ach_mtd', 28, 10)->nullable();
            $table->decimal('juli_target', 28, 10)->nullable();
            $table->decimal('juli_actual', 28, 10)->nullable();
            $table->decimal('juli_ach_mtd', 28, 10)->nullable();
            $table->decimal('agustus_target', 28, 10)->nullable();
            $table->decimal('agustus_actual', 28, 10)->nullable();
            $table->decimal('agustus_ach_mtd', 28, 10)->nullable();
            $table->decimal('september_target', 28, 10)->nullable();
            $table->decimal('september_actual', 28, 10)->nullable();
            $table->decimal('september_ach_mtd', 28, 10)->nullable();
            $table->decimal('oktober_target', 28, 10)->nullable();
            $table->decimal('oktober_actual', 28, 10)->nullable();
            $table->decimal('oktober_ach_mtd', 28, 10)->nullable();
            $table->decimal('november_target', 28, 10)->nullable();
            $table->decimal('november_actual', 28, 10)->nullable();
            $table->decimal('november_ach_mtd', 28, 10)->nullable();
            $table->decimal('desember_target', 28, 10)->nullable();
            $table->decimal('desember_actual', 28, 10)->nullable();
            $table->decimal('desember_ach_mtd', 28, 10)->nullable();

            $table->unique(['import_id', 'tahun', 'list']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('master_finances');
    }
};
