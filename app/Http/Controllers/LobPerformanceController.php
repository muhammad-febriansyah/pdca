<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\DashboardFilter;
use App\Enums\LobMetric;
use App\Models\Lob;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LobPerformanceController extends Controller
{
    public function __invoke(Request $request, DashboardData $data): Response
    {
        $filter = DashboardFilter::fromRequest($request, $data->years());

        return Inertia::render('lob-performance', [
            'filter' => $this->filterProps($filter, $data),
            'hasData' => ! $data->isEmpty(),
            'report' => Inertia::defer(fn () => $data->isEmpty() ? null : [
                'rows' => $data->lobs()->map(fn (Lob $lob) => [
                    'id' => $lob->id,
                    'name' => $lob->name,
                    'color' => $lob->color,
                    ...$this->figures($data, $filter, [$lob]),
                ])->values()->all(),
                'total' => $this->figures($data, $filter, $data->lobs()->all()),
            ]),
        ]);
    }

    /**
     * @param  array<int, Lob>  $lobs
     * @return array<string, mixed>
     */
    private function figures(DashboardData $data, DashboardFilter $filter, array $lobs): array
    {
        $labels = fn (LobMetric $metric) => array_merge(...array_map(fn (Lob $lob) => $data->labels($lob, $metric), array_values($lobs)));
        $last = (int) $filter->lastYear();

        $money = function (LobMetric $metric) use ($data, $filter, $labels, $last): array {
            $names = $labels($metric);
            $values = array_map(fn (int $year) => $data->total($names, $year, $filter->month), $filter->years);

            return [
                'values' => $values,
                'change' => $this->change($data, $values),
                'achievement' => $data->ratio(
                    $data->total($names, $last, $filter->month),
                    $data->total($names, $last, $filter->month, 'target'),
                ),
            ];
        };

        $tad = array_map(function (int $year) use ($data, $filter, $lobs): ?int {
            $counts = array_filter(
                array_map(fn (Lob $lob) => $data->tad($year, $filter->month, $lob), $lobs),
                fn (?int $count) => $count !== null,
            );

            return $counts === [] ? null : array_sum($counts);
        }, $filter->years);

        return [
            'revenue' => $money(LobMetric::Revenue),
            'grossMargin' => $money(LobMetric::GrossMargin),
            'tad' => ['values' => $tad, 'change' => $this->change($data, $tad)],
        ];
    }

    /**
     * @param  list<int|float|null>  $values
     */
    private function change(DashboardData $data, array $values): ?float
    {
        return count($values) < 2 ? null : $data->growth($values[0], $values[count($values) - 1]);
    }
}
