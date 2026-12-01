<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Enums\Month;
use App\Models\Import;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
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
        $labels = $import->finances()->whereNotNull('target_yearly')->orderBy('row_number')->get(['list'])->pluck('list')->unique()->values();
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

        return $import->finances()->where('list', $list)->whereNotNull('target_yearly')->exists() ? $list : DashboardData::REVENUE;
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
            'rows' => $this->tadQuery($import, $request, $filters)
                ->paginate($filters['perPage'], ['id', ...self::TAD_COLUMNS])
                ->withQueryString(),
            'filters' => [...$filters, ...$request->only(array_keys(self::TAD_FILTERS))],
            'options' => $this->tadOptions($import),
        ];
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

        if ($filters['sort'] === 'simid') {
            return $query->orderBy('simid', $filters['direction'])->orderBy('id');
        }

        return $query
            ->orderBy('tahun', $filters['direction'])
            ->orderBy($this->monthOrder(), $filters['direction'])
            ->orderBy('row_number');
    }

    /**
     * Sort periods as months instead of alphabetically.
     */
    private function monthOrder(): Expression
    {
        return DB::raw("case periode when 'JANUARI' then 1 when 'FEBRUARI' then 2 when 'MARET' then 3 when 'APRIL' then 4 when 'MEI' then 5 when 'JUNI' then 6 when 'JULI' then 7 when 'AGUSTUS' then 8 when 'SEPTEMBER' then 9 when 'OKTOBER' then 10 when 'NOVEMBER' then 11 else 12 end");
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

        yield ['No', 'Tahun', 'Bulan', 'Indikator', 'Target', 'Actual', 'ACH MTD'];

        $number = 0;

        foreach ($this->financeRows($import, $this->financeLabel($import, $request)) as $row) {
            if ($years === [] || in_array($row['year'], $years, true)) {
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

        foreach ($this->tadQuery($import, $request, $filters)->toBase()->cursor() as $row) {
            yield [++$number, ...array_map(fn (string $column) => $row->{$column}, self::TAD_COLUMNS)];
        }
    }

    /**
     * Stop spreadsheet programs from running cell text as a formula.
     */
    private function safeCell(string|int|null $value): string|int|null
    {
        return is_string($value) && ! is_numeric($value) && preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'{$value}" : $value;
    }
}
