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
     * Read the filter from the query string, ignoring years that have no data.
     *
     * @param  list<int>  $availableYears
     */
    public static function fromRequest(Request $request, array $availableYears): self
    {
        $requested = array_map(intval(...), explode(',', $request->string('years')->value()));
        $years = array_values(array_intersect($availableYears, $requested));
        $month = $request->integer('month');

        return new self(
            $years === [] ? self::defaultYears($availableYears) : $years,
            Month::fromNumber($month >= 1 && $month <= 12 ? $month : 12),
        );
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
