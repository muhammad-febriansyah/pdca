<?php

namespace Database\Factories;

use App\Enums\ImportIssueLevel;
use App\Models\Import;
use App\Models\ImportIssue;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ImportIssue>
 */
class ImportIssueFactory extends Factory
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
            'level' => ImportIssueLevel::Error,
            'sheet' => 'MASTER FINANCE',
            'row_number' => fake()->numberBetween(3, 73),
            'column_name' => 'List',
            'message' => fake()->sentence(),
        ];
    }
}
