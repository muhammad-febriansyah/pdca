<?php

namespace Database\Factories;

use App\Models\Import;
use App\Models\MasterClosingTad;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MasterClosingTad>
 */
class MasterClosingTadFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'import_id' => Import::factory(),
            'row_number' => fake()->numberBetween(2, 100_000),
            'tahun' => 2025,
            'periode' => 'JANUARI',
            'simid' => fake()->unique()->numerify('PEG########'),
            'status_pegawai' => 'AKTIF',
            'employee_name' => fake()->name(),
            'klien' => 'COM',
            'cabang_klien' => 'COFI JAKARTA',
            'job' => 'AGENT TELECOLLECTION',
            'company' => 'PT. ABC',
            'area' => 'JAKARTA',
            'region' => 'REGIONAL 1',
            'group_klien' => 'OTC',
            'jenis_kontrak' => 'PKWT',
            'penanganan' => 'HO TO HO',
            'lob' => 'LOB CCCM',
            'status_kontrak' => 'Perpanjangan',
            'transaksi_tad' => 'AKTIF',
            'lob_new' => 'LOB CCCM',
        ];
    }
}
