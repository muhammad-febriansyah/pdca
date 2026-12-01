<?php

namespace Database\Factories;

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Models\Lob;
use App\Models\LobMapping;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LobMapping>
 */
class LobMappingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'lob_id' => Lob::factory(),
            'sheet' => LobMappingSheet::Tad,
            'metric' => LobMetric::Tad,
            'source_value' => fake()->unique()->lexify('LOB ????'),
        ];
    }
}
