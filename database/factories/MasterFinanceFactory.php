<?php

namespace Database\Factories;

use App\Models\Import;
use App\Models\MasterFinance;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MasterFinance>
 */
class MasterFinanceFactory extends Factory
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
            'row_number' => fake()->numberBetween(3, 73),
            'tahun' => 2025,
            'list' => fake()->unique()->lexify('Revenue Total LOB ????'),
            'target_yearly' => 1_200_000_000,
            'januari_target' => 100_000_000,
            'januari_actual' => 105_000_000,
            'januari_ach_mtd' => 1.05,
        ];
    }
}
