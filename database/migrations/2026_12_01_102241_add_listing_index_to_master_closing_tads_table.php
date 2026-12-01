<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Holds every column the detail table filters and sorts on, so that pages
     * are found and counted without reading the wide rows themselves.
     */
    public function up(): void
    {
        Schema::table('master_closing_tads', function (Blueprint $table) {
            $table->index(
                ['import_id', 'tahun', 'periode', 'row_number', 'status_pegawai', 'lob_new', 'area', 'region', 'simid'],
                'master_closing_tads_listing_index',
            );
            $table->index(['import_id', 'simid']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('master_closing_tads', function (Blueprint $table) {
            $table->dropIndex('master_closing_tads_listing_index');
            $table->dropIndex(['import_id', 'simid']);
        });
    }
};
