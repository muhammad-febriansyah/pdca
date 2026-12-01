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
        Schema::create('master_closing_tads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('import_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('row_number');
            $table->unsignedSmallInteger('tahun');
            $table->string('periode', 20);
            $table->string('simid', 50);
            $table->string('status_pegawai', 50);
            $table->string('employee_name');
            $table->string('klien', 50);
            $table->string('cabang_klien');
            $table->string('job');
            $table->string('klien_assignment')->nullable();
            $table->string('company');
            $table->string('area', 50)->nullable();
            $table->string('region', 50)->nullable();
            $table->string('group_klien', 50);
            $table->string('jenis_kontrak', 50);
            $table->string('penanganan', 50);
            $table->string('lob', 50)->nullable();
            $table->string('status_kontrak', 50);
            $table->string('transaksi_tad', 50);
            $table->string('lob_new', 50);

            $table->unique(['import_id', 'tahun', 'periode', 'simid']);
            $table->index(['import_id', 'status_pegawai', 'tahun', 'periode', 'lob_new'], 'master_closing_tads_headcount_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('master_closing_tads');
    }
};
