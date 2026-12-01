<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\DashboardFilter;
use App\Enums\LobMetric;
use App\Models\Lob;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, DashboardData $data): Response
    {
        $filter = DashboardFilter::fromRequest($request, $data->years());

        return Inertia::render('dashboard', [
            'filter' => $this->filterProps($filter, $data),
            'hasData' => ! $data->isEmpty(),
            'report' => Inertia::defer(fn () => $data->isEmpty() ? null : [
                'kpis' => $this->kpis($data, $filter),
                'trend' => $this->trend($data, $filter),
                'lobs' => $this->lobs($data, $filter),
                'contribution' => $this->contribution($data, $filter),
            ]),
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function kpis(DashboardData $data, DashboardFilter $filter): array
    {
        $cost = fn (int $year, string $kind = 'actual') => $data->ratio(
            $data->total([DashboardData::OPEX], $year, $filter->month, $kind),
            $data->total([DashboardData::REVENUE], $year, $filter->month, $kind),
        );

        return [
            $this->kpi($data, $filter, 'revenue', 'Revenue', fn (int $year, string $kind = 'actual') => $data->total([DashboardData::REVENUE], $year, $filter->month, $kind)),
            $this->kpi($data, $filter, 'grossMargin', 'Gross Margin', fn (int $year, string $kind = 'actual') => $data->total([DashboardData::GROSS_MARGIN], $year, $filter->month, $kind)),
            $this->kpi($data, $filter, 'tad', 'TAD', fn (int $year, string $kind = 'actual') => $kind === 'actual' ? $data->tad($year, $filter->month) : null),
            $this->kpi($data, $filter, 'cost', 'Cost', $cost),
        ];
    }

    /**
     * @param  callable(int, string=): (int|float|null)  $value
     * @return array<string, mixed>
     */
    private function kpi(DashboardData $data, DashboardFilter $filter, string $key, string $name, callable $value): array
    {
        $first = (int) $filter->firstYear();
        $last = (int) $filter->lastYear();
        $current = $value($last);
        $target = $value($last, 'target');
        $base = $value($first);
        $isCost = $key === 'cost';

        return [
            'key' => $key,
            'name' => $name,
            'value' => $current,
            'target' => $target,
            'achievement' => $target === null ? null : $data->ratio($current, $target),
            'change' => match (true) {
                $first === $last => null,
                $isCost => $current === null || $base === null ? null : $current - $base,
                default => $data->growth($base, $current),
            },
            'history' => array_map(
                fn (int $year) => ['year' => $year, 'value' => $value($year)],
                array_slice($filter->years, 0, -1),
            ),
            'lowerIsBetter' => $isCost,
        ];
    }

    /**
     * @return array<string, list<array{year: int, values: list<int|float|null>}>>
     */
    private function trend(DashboardData $data, DashboardFilter $filter): array
    {
        $perYear = fn (callable $values) => array_map(
            fn (int $year) => ['year' => $year, 'values' => $values($year)],
            $filter->years,
        );

        return [
            'revenue' => $perYear(fn (int $year) => $data->series([DashboardData::REVENUE], $year, $filter->month)),
            'grossMargin' => $perYear(fn (int $year) => $data->series([DashboardData::GROSS_MARGIN], $year, $filter->month)),
            'tad' => $perYear(fn (int $year) => $data->tadSeries($year, $filter->month)),
            'cost' => $perYear(fn (int $year) => $data->costSeries([DashboardData::OPEX], [DashboardData::REVENUE], $year, $filter->month)),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function lobs(DashboardData $data, DashboardFilter $filter): array
    {
        $year = (int) $filter->lastYear();

        return array_values($data->lobs()->map(fn (Lob $lob) => [
            'id' => $lob->id,
            'name' => $lob->name,
            'color' => $lob->color,
            'revenue' => $data->total($data->labels($lob, LobMetric::Revenue), $year, $filter->month),
            'grossMargin' => $data->total($data->labels($lob, LobMetric::GrossMargin), $year, $filter->month),
            'tad' => $data->tad($year, $filter->month, $lob),
        ])->all());
    }

    /**
     * Share of every LOB in the company revenue. What no LOB covers is shown as "Lainnya".
     *
     * @return array{total: float|null, items: list<array{name: string, color: string, value: float, share: float|null}>}
     */
    private function contribution(DashboardData $data, DashboardFilter $filter): array
    {
        $year = (int) $filter->lastYear();
        $total = $data->total([DashboardData::REVENUE], $year, $filter->month);
        $items = [];

        foreach ($data->lobs() as $lob) {
            $value = $data->total($data->labels($lob, LobMetric::Revenue), $year, $filter->month);

            if ($value !== null) {
                $items[] = ['name' => $lob->name, 'color' => $lob->color, 'value' => $value];
            }
        }

        $shown = array_slice($items, 0, 8);
        $rest = $total === null ? 0.0 : $total - array_sum(array_column($shown, 'value'));

        if ($rest > 0) {
            $shown[] = ['name' => 'Lainnya', 'color' => 'chart-neutral', 'value' => $rest];
        }

        return [
            'total' => $total,
            'items' => array_map(fn (array $item) => [...$item, 'share' => $data->ratio($item['value'], $total)], $shown),
        ];
    }
}
