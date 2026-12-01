<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Enums\Month;
use App\Models\Import;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DetailController extends Controller
{
    private const array TAD_FILTERS = [
        'tahun' => 'tahun',
        'periode' => 'periode',
        'lob_new' => 'lob_new',
        'status' => 'status_pegawai',
        'area' => 'area',
        'region' => 'region',
    ];

    /** Every column of MASTER CLOSING TAD that may leave the server: all but the employee name. */
    private const array TAD_COLUMNS = [
        'tahun', 'periode', 'simid', 'status_pegawai', 'klien', 'cabang_klien', 'job', 'klien_assignment', 'company',
        'area', 'region', 'group_klien', 'jenis_kontrak', 'penanganan', 'lob', 'status_kontrak', 'transaksi_tad', 'lob_new',
    ];

    public function index(Request $request): Response
    {
        $import = Import::active()->latest('id')->first();
        $tab = $request->string('tab')->value() === 'tad' ? 'tad' : 'finance';

        return Inertia::render('details', [
            'hasData' => $import !== null,
            'tab' => $tab,
            'finance' => Inertia::defer(fn () => $import !== null && $tab === 'finance' ? $this->finance($import, $request) : null),
            'tad' => Inertia::defer(fn () => $import !== null && $tab === 'tad' ? $this->tad($import, $request) : null),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $import = Import::active()->latest('id')->firstOrFail();
        $isTad = $request->string('tab')->value() === 'tad';

        return response()->streamDownload(function () use ($import, $request, $isTad): void {
            $output = fopen('php://output', 'w');

            if ($output === false) {
                return;
            }

            fwrite($output, "\xEF\xBB\xBF");

            $rows = $isTad ? $this->tadCsv($import, $request) : $this->financeCsv($import, $request);

            foreach ($rows as $row) {
                fputcsv($output, array_map($this->safeCell(...), $row), ';', '"', '');
            }

            fclose($output);
        }, $isTad ? 'master-closing-tad.csv' : 'master-finance.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array<string, mixed>
     */
    private function finance(Import $import, Request $request): array
    {
        $labels = $import->finances()->withFigures()->orderBy('row_number')->get(['list'])->pluck('list')->unique()->values();
        $list = $this->financeLabel($import, $request);

        return [
            'labels' => $labels,
            'list' => $list,
            'isMoney' => preg_match('/^(Ratio |Tax compliance|Cashflow)/i', $list) !== 1,
            'rows' => $this->financeRows($import, $list),
        ];
    }

    private function financeLabel(Import $import, Request $request): string
    {
        $list = $request->string('list')->value();

        return $import->finances()->where('list', $list)->withFigures()->exists() ? $list : DashboardData::REVENUE;
    }

    /**
     * @return list<array{year: int, month: string, list: string, target: string|null, actual: string|null, achievement: string|null}>
     */
    private function financeRows(Import $import, string $list): array
    {
        return array_values($import->finances()
            ->where('list', $list)
            ->orderBy('tahun')
            ->get()
            ->flatMap(fn (MasterFinance $row) => array_map(fn (Month $month) => [
                'year' => $row->tahun,
                'month' => $month->label(),
                'list' => $row->list,
                'target' => $row->getAttribute("{$month->value}_target"),
                'actual' => $row->getAttribute("{$month->value}_actual"),
                'achievement' => (float) $row->getAttribute("{$month->value}_target") === 0.0
                    ? null
                    : $row->getAttribute("{$month->value}_ach_mtd"),
            ], Month::cases()))
            ->all());
    }

    /**
     * @return array<string, mixed>
     */
    private function tad(Import $import, Request $request): array
    {
        $filters = $this->tableFilters($request, ['periode', 'simid'], 'periode', perPage: 25);

        return [
            'rows' => $this->tadPage($import, $request, $filters),
            'filters' => [...$filters, ...$request->only(array_keys(self::TAD_FILTERS))],
            'options' => $this->tadOptions($import),
        ];
    }

    /**
     * Find the page by id first, which an index answers on its own, and read the
     * wide rows only for what is shown.
     *
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @return LengthAwarePaginator<int, MasterClosingTad>
     */
    private function tadPage(Import $import, Request $request, array $filters): LengthAwarePaginator
    {
        $periods = $this->tadPeriods($import, $request, $filters);
        $page = Paginator::resolveCurrentPage();
        $offset = ($page - 1) * $filters['perPage'];

        $ids = $filters['sort'] === 'simid'
            ? $this->tadBySimid($import, $request, $filters)->offset($offset)->limit($filters['perPage'])->pluck('id')->all()
            : $this->tadIdsByPeriod($import, $request, $filters, $periods, $offset);

        $rows = MasterClosingTad::query()
            ->findMany($ids, ['id', ...self::TAD_COLUMNS])
            ->sortBy(fn (MasterClosingTad $row) => array_search($row->id, $ids, true))
            ->values();

        return (new LengthAwarePaginator($rows, array_sum(array_column($periods, 'total')), $filters['perPage'], $page, [
            'path' => Paginator::resolveCurrentPath(),
        ]))->withQueryString();
    }

    /**
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @return Builder<MasterClosingTad>
     */
    private function tadQuery(Import $import, Request $request, array $filters): Builder
    {
        $query = MasterClosingTad::query()->whereBelongsTo($import);

        foreach (self::TAD_FILTERS as $parameter => $column) {
            $value = $request->string($parameter)->value();

            if ($value !== '') {
                $query->where($column, $value);
            }
        }

        if ($filters['search'] !== '') {
            $query->whereLike('simid', "%{$filters['search']}%");
        }

        return $query;
    }

    /**
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @return Builder<MasterClosingTad>
     */
    private function tadBySimid(Import $import, Request $request, array $filters): Builder
    {
        return $this->tadQuery($import, $request, $filters)->orderBy('simid', $filters['direction'])->orderBy('id', $filters['direction']);
    }

    /**
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @param  array{tahun: int, periode: string, total: int}  $period
     * @return Builder<MasterClosingTad>
     */
    private function tadOfPeriod(Import $import, Request $request, array $filters, array $period): Builder
    {
        return $this->tadQuery($import, $request, $filters)
            ->where('tahun', $period['tahun'])
            ->where('periode', $period['periode'])
            ->orderBy('row_number');
    }

    /**
     * Periods with their number of matching rows, sorted as months instead of alphabetically.
     *
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @return list<array{tahun: int, periode: string, total: int}>
     */
    private function tadPeriods(Import $import, Request $request, array $filters): array
    {
        $count = fn (): array => array_values($this->tadQuery($import, $request, $filters)
            ->useIndex('master_closing_tads_listing_index')
            ->groupBy('tahun', 'periode')
            ->selectRaw('tahun, periode, count(*) as total')
            ->toBase()
            ->get()
            ->map(fn (object $row) => ['tahun' => (int) $row->tahun, 'periode' => (string) $row->periode, 'total' => (int) $row->total])
            ->all());

        $isFiltered = implode('', [$filters['search'], ...$request->only(array_keys(self::TAD_FILTERS))]) !== '';
        $periods = $isFiltered ? $count() : Cache::rememberForever("details.tad-periods.{$import->id}", $count);

        usort($periods, fn (array $a, array $b) => [$a['tahun'], Month::tryFromPeriode($a['periode'])?->number()] <=> [$b['tahun'], Month::tryFromPeriode($b['periode'])?->number()]);

        return $filters['direction'] === 'desc' ? array_reverse($periods) : $periods;
    }

    /**
     * Skip whole periods until the page starts, then read it from the periods it covers.
     *
     * @param  array{search: string, sort: string, direction: 'asc'|'desc', perPage: int}  $filters
     * @param  list<array{tahun: int, periode: string, total: int}>  $periods
     * @return list<int>
     */
    private function tadIdsByPeriod(Import $import, Request $request, array $filters, array $periods, int $offset): array
    {
        $ids = [];

        foreach ($periods as $period) {
            $missing = $filters['perPage'] - count($ids);

            if ($missing === 0) {
                break;
            }

            if ($offset < $period['total']) {
                array_push($ids, ...$this->tadOfPeriod($import, $request, $filters, $period)->offset($offset)->limit($missing)->pluck('id')->all());
            }

            $offset = max(0, $offset - $period['total']);
        }

        return $ids;
    }

    /**
     * @return array<string, list<string>>
     */
    private function tadOptions(Import $import): array
    {
        return Cache::rememberForever("details.tad-options.{$import->id}", function () use ($import): array {
            $options = [];

            foreach (self::TAD_FILTERS as $parameter => $column) {
                $options[$parameter] = array_values($import->closingTads()
                    ->useIndex('master_closing_tads_listing_index')
                    ->whereNotNull($column)
                    ->distinct()
                    ->orderBy($column)
                    ->pluck($column)
                    ->map(fn (mixed $value) => (string) $value)
                    ->all());
            }

            usort($options['periode'], fn (string $a, string $b) => Month::tryFromPeriode($a)?->number() <=> Month::tryFromPeriode($b)?->number());

            return $options;
        });
    }

    /**
     * @return iterable<list<string|int|null>>
     */
    private function financeCsv(Import $import, Request $request): iterable
    {
        $years = array_filter(array_map(intval(...), explode(',', $request->string('years')->value())));
        $keyword = mb_strtolower($request->string('search')->value());

        yield ['No', 'Tahun', 'Bulan', 'Indikator', 'Target', 'Actual', 'ACH MTD'];

        $number = 0;

        foreach ($this->financeRows($import, $this->financeLabel($import, $request)) as $row) {
            $isFound = str_contains(mb_strtolower("{$row['list']} {$row['month']}"), $keyword);

            if ($isFound && ($years === [] || in_array($row['year'], $years, true))) {
                yield [++$number, $row['year'], $row['month'], $row['list'], $row['target'], $row['actual'], $row['achievement']];
            }
        }
    }

    /**
     * @return iterable<list<string|int|null>>
     */
    private function tadCsv(Import $import, Request $request): iterable
    {
        yield ['No', ...array_map(mb_strtoupper(...), self::TAD_COLUMNS)];

        $number = 0;
        $filters = $this->tableFilters($request, ['periode', 'simid'], 'periode');

        $queries = $filters['sort'] === 'simid'
            ? [$this->tadBySimid($import, $request, $filters)]
            : array_map(
                fn (array $period) => $this->tadOfPeriod($import, $request, $filters, $period),
                $this->tadPeriods($import, $request, $filters),
            );

        foreach ($queries as $query) {
            foreach ($query->toBase()->select(self::TAD_COLUMNS)->cursor() as $row) {
                yield [++$number, ...array_map(fn (string $column) => $row->{$column}, self::TAD_COLUMNS)];
            }
        }
    }

    /**
     * Stop spreadsheet programs from running cell text as a formula.
     */
    private function safeCell(string|int|float|null $value): string|int|float|null
    {
        return is_string($value) && ! is_numeric($value) && preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'{$value}" : $value;
    }
}
