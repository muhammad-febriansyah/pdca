<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\DashboardFilter;
use App\Enums\LobMetric;
use App\Models\Lob;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrendController extends Controller
{
    public function __invoke(Request $request, DashboardData $data): Response
    {
        $filter = DashboardFilter::fromRequest($request, $data->years());
        $lob = $data->lobs()->firstWhere('id', $request->integer('lob'));

        return Inertia::render('trends', [
            'filter' => $this->filterProps($filter, $data),
            'lobs' => $data->lobs()->map(fn (Lob $item) => ['id' => $item->id, 'name' => $item->name])->values()->all(),
            'lob' => $lob?->id,
            'hasData' => ! $data->isEmpty(),
            'report' => Inertia::defer(fn () => $data->isEmpty() ? null : $this->report($data, $filter, $lob)),
        ]);
    }

    /**
     * @return array<string, list<array{year: int, values: list<int|float|null>}>>
     */
    private function report(DashboardData $data, DashboardFilter $filter, ?Lob $lob): array
    {
        $labels = fn (LobMetric $metric, string $company) => $lob === null ? [$company] : $data->labels($lob, $metric);
        $revenue = $labels(LobMetric::Revenue, DashboardData::REVENUE);
        $margin = $labels(LobMetric::GrossMargin, DashboardData::GROSS_MARGIN);
        $opex = $labels(LobMetric::Opex, DashboardData::OPEX);

        $perYear = fn (callable $values) => array_map(
            fn (int $year) => ['year' => $year, 'values' => $values($year)],
            $filter->years,
        );

        return [
            'revenue' => $perYear(fn (int $year) => $data->series($revenue, $year, $filter->month)),
            'grossMargin' => $perYear(fn (int $year) => $data->series($margin, $year, $filter->month)),
            'tad' => $perYear(fn (int $year) => $data->tadSeries($year, $filter->month, $lob)),
            'cost' => $perYear(fn (int $year) => $data->costSeries($opex, $revenue, $year, $filter->month)),
        ];
    }
}
