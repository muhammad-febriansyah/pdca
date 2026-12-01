<?php

namespace App\Actions\Dashboard;

use App\Enums\Month;
use Illuminate\Http\Request;

readonly class DashboardFilter
{
    /**
     * @param  list<int>  $years
     */
    public function __construct(public array $years, public Month $month) {}

    /**
     * Read the filter from the query string, ignoring years that have no data. Without
     * a month it ends at the last one that has figures, so every total is complete.
     */
    public static function fromRequest(Request $request, DashboardData $data): self
    {
        $availableYears = $data->years();
        $requested = array_map(intval(...), explode(',', $request->string('years')->value()));
        $years = array_values(array_intersect($availableYears, $requested));
        $years = $years === [] ? self::defaultYears($availableYears) : $years;
        $month = $request->integer('month');

        return new self($years, $month >= 1 && $month <= 12
            ? Month::fromNumber($month)
            : $data->lastMonth((int) array_last($years)) ?? Month::Desember);
    }

    public function firstYear(): ?int
    {
        return $this->years[0] ?? null;
    }

    public function lastYear(): ?int
    {
        return $this->years === [] ? null : $this->years[count($this->years) - 1];
    }

    /**
     * The two most recent years that have started; projections are opt-in.
     *
     * @param  list<int>  $availableYears
     * @return list<int>
     */
    private static function defaultYears(array $availableYears): array
    {
        $started = array_values(array_filter($availableYears, fn (int $year) => $year <= now()->year));

        return array_slice($started === [] ? $availableYears : $started, -2);
    }
}
