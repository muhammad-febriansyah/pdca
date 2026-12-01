<?php

namespace App\Actions\Dashboard;

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Enums\Month;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

/**
 * Figures of the active import. Money comes from MASTER FINANCE, headcount is
 * the number of distinct active SIMID in a month of MASTER CLOSING TAD.
 */
class DashboardData
{
    public const string REVENUE = 'Revenue Company Total';

    public const string GROSS_MARGIN = 'Gross Margin Company Total';

    public const string OPEX = 'Opex Company Total';

    private ?Import $import;

    /** @var array<int, array<string, MasterFinance>> */
    private array $finance = [];

    /** @var array<int, array<string, array<string, int>>>|null */
    private ?array $headcount = null;

    /** @var Collection<int, Lob> */
    private Collection $lobs;

    public function __construct()
    {
        $this->import = Import::active()->latest('id')->first();
        $this->lobs = Lob::with('mappings')->orderBy('sort_order')->orderBy('id')->get();

        if ($this->import === null) {
            return;
        }

        foreach ($this->import->finances()->orderBy('row_number')->get() as $row) {
            $this->finance[$row->tahun][mb_strtolower($row->list)] = $row;
        }
    }

    public function isEmpty(): bool
    {
        return $this->finance === [];
    }

    /**
     * @return list<int>
     */
    public function years(): array
    {
        $years = array_keys($this->finance);
        sort($years);

        return $years;
    }

    /**
     * @return Collection<int, Lob>
     */
    public function lobs(): Collection
    {
        return $this->lobs;
    }

    /**
     * Year-to-date total, or null when the label or every month is missing.
     *
     * @param  list<string>  $labels
     */
    public function total(array $labels, int $year, Month $month, string $kind = 'actual'): ?float
    {
        $total = null;

        foreach ($month->yearToDate() as $current) {
            $value = $this->value($labels, $year, $current, $kind);

            if ($value !== null) {
                $total = ($total ?? 0.0) + $value;
            }
        }

        return $total;
    }

    /**
     * Monthly figures of the company or one LOB for every selected year, with the
     * targets of the last one. TAD has no target in the workbook.
     *
     * @return array<string, mixed>
     */
    public function trend(DashboardFilter $filter, ?Lob $lob = null): array
    {
        $revenue = $lob === null ? [self::REVENUE] : $this->labels($lob, LobMetric::Revenue);
        $margin = $lob === null ? [self::GROSS_MARGIN] : $this->labels($lob, LobMetric::GrossMargin);
        $opex = $lob === null ? [self::OPEX] : $this->labels($lob, LobMetric::Opex);
        $last = (int) $filter->lastYear();

        $perYear = fn (callable $values) => array_map(
            fn (int $year) => ['year' => $year, 'values' => $values($year)],
            $filter->years,
        );

        return [
            'revenue' => $perYear(fn (int $year) => $this->series($revenue, $year, $filter->month)),
            'grossMargin' => $perYear(fn (int $year) => $this->series($margin, $year, $filter->month)),
            'tad' => $perYear(fn (int $year) => $this->tadSeries($year, $filter->month, $lob)),
            'cost' => $perYear(fn (int $year) => $this->costSeries($opex, $revenue, $year, $filter->month)),
            'summary' => [
                'revenue' => $this->summary($filter, fn (int $year) => $this->total($revenue, $year, $filter->month)),
                'grossMargin' => $this->summary($filter, fn (int $year) => $this->total($margin, $year, $filter->month)),
                'tad' => $this->summary($filter, fn (int $year) => $this->tad($year, $filter->month, $lob)),
                'cost' => $this->summary($filter, fn (int $year) => $this->ratio(
                    $this->total($opex, $year, $filter->month),
                    $this->total($revenue, $year, $filter->month),
                ), isShare: true),
            ],
            'targets' => [
                'revenue' => $this->series($revenue, $last, $filter->month, 'target'),
                'grossMargin' => $this->series($margin, $last, $filter->month, 'target'),
                'cost' => $this->costSeries($opex, $revenue, $last, $filter->month, 'target'),
            ],
        ];
    }

    /**
     * The last selected year compared with the first. Shares change in percentage points.
     *
     * @param  callable(int): (int|float|null)  $value
     * @return array{value: int|float|null, change: float|null}
     */
    private function summary(DashboardFilter $filter, callable $value, bool $isShare = false): array
    {
        $first = (int) $filter->firstYear();
        $last = (int) $filter->lastYear();
        $current = $value($last);
        $base = $first === $last ? null : $value($first);

        return [
            'value' => $current,
            'change' => match (true) {
                $current === null || $base === null => null,
                $isShare => (float) ($current - $base),
                default => $this->growth($base, $current),
            },
        ];
    }

    /**
     * @param  list<string>  $labels
     * @return list<float|null>
     */
    public function series(array $labels, int $year, Month $month, string $kind = 'actual'): array
    {
        return array_map(fn (Month $current) => $this->value($labels, $year, $current, $kind), $month->yearToDate());
    }

    /**
     * Opex as a share of revenue, per month.
     *
     * @param  list<string>  $opex
     * @param  list<string>  $revenue
     * @return list<float|null>
     */
    public function costSeries(array $opex, array $revenue, int $year, Month $month, string $kind = 'actual'): array
    {
        return array_map(
            fn (Month $current) => $this->ratio($this->value($opex, $year, $current, $kind), $this->value($revenue, $year, $current, $kind)),
            $month->yearToDate(),
        );
    }

    public function tad(int $year, Month $month, ?Lob $lob = null): ?int
    {
        $counts = $this->headcount()[$year][$month->periode()] ?? [];

        if ($lob !== null) {
            $counts = array_intersect_key($counts, array_flip($this->labels($lob, LobMetric::Tad)));
        }

        return $counts === [] ? null : array_sum($counts);
    }

    /**
     * @return list<int|null>
     */
    public function tadSeries(int $year, Month $month, ?Lob $lob = null): array
    {
        return array_map(fn (Month $current) => $this->tad($year, $current, $lob), $month->yearToDate());
    }

    /**
     * The names a LOB has in the workbook, in lower case.
     *
     * @return list<string>
     */
    public function labels(Lob $lob, LobMetric $metric): array
    {
        $sheet = $metric === LobMetric::Tad ? LobMappingSheet::Tad : LobMappingSheet::Finance;

        return array_values($lob->mappings
            ->filter(fn (LobMapping $mapping) => $mapping->sheet === $sheet && $mapping->metric === $metric)
            ->map(fn (LobMapping $mapping) => mb_strtolower($mapping->source_value))
            ->all());
    }

    public function ratio(?float $value, ?float $base): ?float
    {
        return $value === null || $base === null || $base === 0.0 ? null : $value / $base;
    }

    /**
     * Measured against the size of the base, so a loss that shrinks counts as growth.
     */
    public function growth(int|float|null $from, int|float|null $to): ?float
    {
        return $from === null || $to === null || (float) $from === 0.0 ? null : ($to - $from) / abs($from);
    }

    /**
     * Share of the target that was reached. It has no meaning for a target of zero or less.
     */
    public function achievement(?float $actual, ?float $target): ?float
    {
        return $target !== null && $target > 0 ? $this->ratio($actual, $target) : null;
    }

    /**
     * Months without company revenue. A zero means the month has not been filled in yet.
     *
     * @return list<Month>
     */
    public function missingMonths(int $year): array
    {
        return array_values(array_filter(
            Month::cases(),
            fn (Month $month) => (float) $this->value([self::REVENUE], $year, $month) === 0.0,
        ));
    }

    /**
     * The last month of a year that has figures.
     */
    public function lastMonth(int $year): ?Month
    {
        $missing = $this->missingMonths($year);

        return array_find(array_reverse(Month::cases()), fn (Month $month) => ! in_array($month, $missing, true));
    }

    /**
     * @param  list<string>  $labels
     */
    private function value(array $labels, int $year, Month $month, string $kind = 'actual'): ?float
    {
        $total = null;

        foreach ($labels as $label) {
            $value = ($this->finance[$year][mb_strtolower($label)] ?? null)?->getAttribute("{$month->value}_{$kind}");

            if ($value !== null) {
                $total = ($total ?? 0.0) + (float) $value;
            }
        }

        return $total;
    }

    /**
     * Calculate what the first visitor after an import would otherwise wait for.
     */
    public function warm(): void
    {
        $this->headcount();
    }

    /**
     * An import never changes once it is active, so its counts can be cached for good.
     *
     * @return array<int, array<string, array<string, int>>>
     */
    private function headcount(): array
    {
        $import = $this->import;

        if ($import === null) {
            return [];
        }

        return $this->headcount ??= Cache::rememberForever("dashboard.headcount.{$import->id}", function () use ($import): array {
            $counts = [];

            $rows = MasterClosingTad::query()
                ->whereBelongsTo($import)
                ->where('status_pegawai', 'AKTIF')
                ->groupBy('tahun', 'periode', 'lob_new')
                ->selectRaw('tahun, periode, lob_new, count(distinct simid) as total')
                ->toBase()
                ->get();

            foreach ($rows as $row) {
                $counts[(int) $row->tahun][$row->periode][mb_strtolower($row->lob_new)] = (int) $row->total;
            }

            return $counts;
        });
    }
}
