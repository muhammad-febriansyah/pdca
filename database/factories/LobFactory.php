<?php

namespace Database\Factories;

use App\Models\Lob;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lob>
 */
class LobFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->lexify('LOB ????'),
            'name' => fn (array $attributes) => $attributes['code'],
            'color' => 'chart-1',
            'sort_order' => fake()->numberBetween(1, 100),
        ];
    }
}
