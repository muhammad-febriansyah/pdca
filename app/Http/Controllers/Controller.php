<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\DashboardFilter;
use App\Enums\Month;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

abstract class Controller
{
    /**
     * @return array{years: list<int>, month: int, availableYears: list<int>, missing: list<array{year: int, months: list<int>}>}
     */
    protected function filterProps(DashboardFilter $filter, DashboardData $data): array
    {
        return [
            'years' => $filter->years,
            'month' => $filter->month->number(),
            'availableYears' => $data->years(),
            'missing' => $this->missingMonths($filter, $data),
        ];
    }

    /**
     * Selected months that have no figures yet, which makes totals incomplete.
     *
     * @return list<array{year: int, months: list<int>}>
     */
    private function missingMonths(DashboardFilter $filter, DashboardData $data): array
    {
        $missing = array_map(fn (int $year) => [
            'year' => $year,
            'months' => array_values(array_filter(
                array_map(fn (Month $month) => $month->number(), $data->missingMonths($year)),
                fn (int $month) => $month <= $filter->month->number(),
            )),
        ], $filter->years);

        return array_values(array_filter($missing, fn (array $item) => $item['months'] !== []));
    }

    protected function toast(string $message, string $type = 'success'): void
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);
    }

    /**
     * Table state from the query string, limited to what the server allows.
     *
     * @param  list<string>  $sortable
     * @return array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}
     */
    protected function tableFilters(Request $request, array $sortable, string $default, string $defaultDirection = 'desc', int $perPage = 10): array
    {
        $sort = $request->string('sort')->value();
        $isSortable = in_array($sort, $sortable, true);
        $direction = $isSortable ? $request->string('direction')->value() : $defaultDirection;
        $requestedSize = $request->integer('per_page');

        return [
            'search' => $request->string('search')->trim()->limit(100, '')->value(),
            'sort' => $isSortable ? $sort : $default,
            'direction' => $direction === 'asc' ? 'asc' : 'desc',
            'perPage' => in_array($requestedSize, [10, 25, 50, 100], true) ? $requestedSize : $perPage,
        ];
    }

    /**
     * Limit a query to the days between "from" and "to", both included.
     *
     * @param  Builder<*>  $query
     */
    protected function whereDateRange(Builder $query, Request $request, string $column = 'created_at'): void
    {
        $from = $this->date($request->string('from')->value());
        $to = $this->date($request->string('to')->value());

        if ($from !== null) {
            $query->where($column, '>=', $from->startOfDay());
        }

        if ($to !== null) {
            $query->where($column, '<=', $to->endOfDay());
        }
    }

    private function date(string $value): ?Carbon
    {
        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1 && strtotime($value) !== false ? Carbon::parse($value) : null;
    }
}
