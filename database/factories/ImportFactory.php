<?php

namespace Database\Factories;

use App\Enums\ImportStatus;
use App\Models\Import;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Import>
 */
class ImportFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'original_name' => fake()->slug(2).'.xlsx',
            'file_hash' => hash('sha256', fake()->uuid()),
            'status' => ImportStatus::Pending,
        ];
    }

    /**
     * Indicate that the import is the one shown on the dashboard.
     */
    public function active(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => ImportStatus::Active,
            'progress' => 100,
            'started_at' => now()->subMinute(),
            'finished_at' => now(),
        ]);
    }
}
