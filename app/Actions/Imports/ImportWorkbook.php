<?php

namespace App\Actions\Imports;

use App\Enums\ImportStatus;
use App\Enums\Month;
use App\Models\Import;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use OpenSpout\Common\Entity\Cell\FormulaCell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Reader;
use OpenSpout\Reader\XLSX\Sheet;
use Throwable;

/**
 * Reads the two master sheets of an uploaded workbook into the database and,
 * only when everything is valid, makes them the data shown on the dashboard.
 */
class ImportWorkbook
{
    public const string FINANCE_SHEET = 'MASTER FINANCE';

    public const string TAD_SHEET = 'MASTER CLOSING TAD';

    private const int CHUNK = 500;

    private const int YEAR_BLOCK = 37;

    /** The company totals the dashboard cannot work without. */
    private const array REQUIRED_LABELS = [
        'Revenue Company Total',
        'Gross Margin Company Total',
        'Opex Company Total',
        'Gross Profit Company Total',
    ];

    /** Headers of MASTER CLOSING TAD in order, with the column they are stored in. */
    private const array TAD_HEADERS = [
        'TAHUN' => 'tahun',
        'PERIODE' => 'periode',
        'SIMID' => 'simid',
        'status_pegawai' => 'status_pegawai',
        'EMPLOYEE_NAME' => 'employee_name',
        'klien' => 'klien',
        'cabang_klien' => 'cabang_klien',
        'job' => 'job',
        'Klien Assignment' => 'klien_assignment',
        'company' => 'company',
        'AREA' => 'area',
        'REGION' => 'region',
        'Group klien' => 'group_klien',
        'jenis_kontrak' => 'jenis_kontrak',
        'PENANGANAN' => 'penanganan',
        'LOB' => 'lob',
        'Status Kontrak' => 'status_kontrak',
        'TRANSAKSI TAD' => 'transaksi_tad',
        'LOB NEW' => 'lob_new',
    ];

    private const array TAD_NULLABLE = ['klien_assignment', 'area', 'region', 'lob'];

    private const int TEXT_LIMIT = 255;

    private const array TAD_TEXT_LIMITS = [
        'simid' => 50, 'status_pegawai' => 50, 'klien' => 50, 'area' => 50, 'region' => 50, 'group_klien' => 50,
        'jenis_kontrak' => 50, 'penanganan' => 50, 'lob' => 50, 'status_kontrak' => 50, 'transaksi_tad' => 50, 'lob_new' => 50,
    ];

    /** @var array<string, int> */
    private array $tadPerPeriod = [];

    public function __construct(private MapLobs $mapLobs) {}

    /**
     * @throws Throwable
     */
    public function handle(Import $import, string $path): bool
    {
        $issues = new IssueLog;
        $this->tadPerPeriod = [];

        $import->update(['status' => ImportStatus::Processing, 'progress' => 1, 'started_at' => now()]);

        $this->read($import, $path, $issues);

        if (! $issues->hasErrors()) {
            $this->checkHeadcount($issues);
        }

        if ($issues->hasErrors()) {
            $this->reject($import, $issues);

            return false;
        }

        $this->activate($import, $issues);

        return true;
    }

    public function discard(Import $import): void
    {
        $import->finances()->delete();
        $import->closingTads()->delete();
    }

    private function read(Import $import, string $path, IssueLog $issues): void
    {
        $reader = new Reader;
        $reader->open($path);

        $found = [];

        try {
            foreach ($reader->getSheetIterator() as $sheet) {
                $name = mb_strtoupper($this->text($sheet->getName()));

                if ($name === self::FINANCE_SHEET) {
                    $found[] = $name;
                    $this->readFinance($import, $sheet, $issues);
                    $import->update(['progress' => 10]);
                } elseif ($name === self::TAD_SHEET) {
                    $found[] = $name;
                    $this->readTad($import, $sheet, $issues);
                }

                if (count($found) === 2) {
                    break;
                }
            }
        } finally {
            $reader->close();
        }

        foreach (array_diff([self::FINANCE_SHEET, self::TAD_SHEET], $found) as $missing) {
            $issues->error($missing, "Sheet {$missing} tidak ditemukan. Periksa nama sheet di file Excel.");
        }
    }

    private function readFinance(Import $import, Sheet $sheet, IssueLog $issues): void
    {
        $blocks = [];
        $labels = [];
        $seen = [];
        $records = [];

        foreach ($sheet->getRowIterator() as $number => $row) {
            $cells = $this->values($row);

            if ($number === 1) {
                $blocks = $this->yearBlocks($cells);

                continue;
            }

            if ($number === 2) {
                if (! $this->hasFinanceHeader($cells, $blocks, $issues)) {
                    return;
                }

                continue;
            }

            $label = $this->text($cells[0] ?? null);

            if ($label === '') {
                continue;
            }

            if (mb_strlen($label) > self::TEXT_LIMIT) {
                $issues->error(self::FINANCE_SHEET, 'Teks melebihi '.self::TEXT_LIMIT.' karakter.', $number, 'List');

                continue;
            }

            if (isset($seen[mb_strtolower($label)])) {
                $issues->error(self::FINANCE_SHEET, "List \"{$label}\" muncul lebih dari satu kali.", $number, 'List');

                continue;
            }

            $seen[mb_strtolower($label)] = true;
            $labels[] = $label;

            foreach ($blocks as $year => $offset) {
                $records[] = $this->financeRecord($import, $cells, $label, $number, $year, $offset, $issues);
            }
        }

        foreach (array_diff(self::REQUIRED_LABELS, $labels) as $missing) {
            $issues->error(self::FINANCE_SHEET, "Baris \"{$missing}\" tidak ditemukan.", column: 'List');
        }

        if ($blocks === []) {
            $issues->error(self::FINANCE_SHEET, 'Tahun tidak ditemukan di baris 1.', 1);
        }

        foreach (array_chunk($records, 50) as $chunk) {
            DB::table('master_finances')->insert($chunk);
        }

        $import->update(['finance_row_count' => count($records)]);
    }

    /**
     * Every year repeats the same 37 columns, so a new year only adds another block.
     *
     * @param  list<mixed>  $cells
     * @return array<int, int>
     */
    private function yearBlocks(array $cells): array
    {
        $blocks = [];

        for ($offset = 1; $offset < count($cells); $offset++) {
            $year = $this->year($cells[$offset]);

            if ($year !== null) {
                $blocks[$year] = $offset;
            }
        }

        return $blocks;
    }

    /**
     * @param  list<mixed>  $cells
     * @param  array<int, int>  $blocks
     */
    private function hasFinanceHeader(array $cells, array $blocks, IssueLog $issues): bool
    {
        $expected = ['Target Yearly'];

        foreach (Month::cases() as $month) {
            array_push($expected, "{$month->label()} Target", "{$month->label()} Actual", "{$month->label()} Ach MTD");
        }

        if (mb_strtolower($this->text($cells[0] ?? null)) !== 'list') {
            $issues->error(self::FINANCE_SHEET, 'Header "List" tidak ditemukan.', 2, 'List');

            return false;
        }

        foreach ($blocks as $year => $offset) {
            foreach ($expected as $index => $header) {
                if (mb_strtolower($this->text($cells[$offset + $index] ?? null)) !== mb_strtolower($header)) {
                    $issues->error(self::FINANCE_SHEET, "Header \"{$header}\" tahun {$year} tidak ditemukan.", 2, $header);

                    return false;
                }
            }
        }

        return true;
    }

    /**
     * @param  list<mixed>  $cells
     * @return array<string, mixed>
     */
    private function financeRecord(Import $import, array $cells, string $label, int $number, int $year, int $offset, IssueLog $issues): array
    {
        $columns = ['target_yearly'];

        foreach (Month::cases() as $month) {
            array_push($columns, "{$month->value}_target", "{$month->value}_actual", "{$month->value}_ach_mtd");
        }

        $record = ['import_id' => $import->id, 'row_number' => $number, 'tahun' => $year, 'list' => $label];

        for ($index = 0; $index < self::YEAR_BLOCK; $index++) {
            $value = $cells[$offset + $index] ?? null;

            if ($value === null || $value === '') {
                $record[$columns[$index]] = null;

                continue;
            }

            if (! is_int($value) && ! is_float($value) && ! is_numeric($value)) {
                $issues->error(self::FINANCE_SHEET, "Nilai \"{$label}\" tahun {$year} bukan angka.", $number, $columns[$index]);
                $record[$columns[$index]] = null;

                continue;
            }

            $record[$columns[$index]] = $this->decimal($value);
        }

        return $record;
    }

    private function readTad(Import $import, Sheet $sheet, IssueLog $issues): void
    {
        $seen = [];
        $records = [];
        $count = 0;
        $columns = array_values(self::TAD_HEADERS);

        foreach ($sheet->getRowIterator() as $number => $row) {
            $cells = $this->values($row);

            if ($number === 1) {
                foreach (array_keys(self::TAD_HEADERS) as $index => $header) {
                    if (mb_strtolower($this->text($cells[$index] ?? null)) !== mb_strtolower($header)) {
                        $issues->error(self::TAD_SHEET, "Header \"{$header}\" tidak ditemukan.", 1, $header);

                        return;
                    }
                }

                continue;
            }

            $simid = $this->text($cells[2] ?? null);

            if ($simid === '' && $this->text($cells[0] ?? null) === '' && $this->text($cells[1] ?? null) === '') {
                continue;
            }

            $record = $this->tadRecord($import, $cells, $columns, $number, $issues);

            if ($record === null) {
                if ($issues->isFull()) {
                    return;
                }

                continue;
            }

            $key = "{$record['tahun']}|{$record['periode']}|".mb_strtolower($simid);

            if (isset($seen[$key])) {
                $issues->error(self::TAD_SHEET, "SIMID ganda pada periode {$record['periode']} {$record['tahun']}.", $number, 'SIMID');

                if ($issues->isFull()) {
                    return;
                }

                continue;
            }

            $seen[$key] = true;
            $records[] = $record;
            $count++;

            if (mb_strtoupper($record['status_pegawai']) === 'AKTIF') {
                $period = sprintf('%d-%02d', $record['tahun'], Month::tryFromPeriode($record['periode'])?->number());
                $this->tadPerPeriod[$period] = ($this->tadPerPeriod[$period] ?? 0) + 1;
            }

            if (count($records) === self::CHUNK) {
                DB::table('master_closing_tads')->insert($records);
                $records = [];

                if ($count % 5000 === 0) {
                    $import->update(['progress' => $this->tadProgress($count), 'tad_row_count' => $count]);
                }
            }
        }

        if ($records !== []) {
            DB::table('master_closing_tads')->insert($records);
        }

        if ($count === 0 && ! $issues->hasErrors()) {
            $issues->error(self::TAD_SHEET, 'Sheet tidak berisi data.');
        }

        $import->update(['progress' => 95, 'tad_row_count' => $count]);
    }

    /**
     * @param  list<mixed>  $cells
     * @param  list<string>  $columns
     * @return array<string, mixed>|null
     */
    private function tadRecord(Import $import, array $cells, array $columns, int $number, IssueLog $issues): ?array
    {
        $record = ['import_id' => $import->id, 'row_number' => $number];

        foreach ($columns as $index => $column) {
            $value = $this->text($cells[$index] ?? null);
            $limit = self::TAD_TEXT_LIMITS[$column] ?? self::TEXT_LIMIT;

            if (mb_strlen($value) > $limit) {
                $issues->error(self::TAD_SHEET, "Teks melebihi {$limit} karakter.", $number, $column);

                return null;
            }

            $record[$column] = $value === '' && in_array($column, self::TAD_NULLABLE, true) ? null : $value;
        }

        $year = $this->year($cells[0] ?? null);
        $month = Month::tryFromPeriode((string) $record['periode']);

        if ($year === null) {
            $issues->error(self::TAD_SHEET, 'Tahun tidak valid.', $number, 'TAHUN');
        }

        if ($month === null) {
            $issues->error(self::TAD_SHEET, 'Periode bukan nama bulan.', $number, 'PERIODE');
        }

        if ($record['simid'] === '') {
            $issues->error(self::TAD_SHEET, 'SIMID kosong.', $number, 'SIMID');
        }

        if ($year === null || $month === null || $record['simid'] === '') {
            return null;
        }

        return [...$record, 'tahun' => $year, 'periode' => $month->periode()];
    }

    private function checkHeadcount(IssueLog $issues): void
    {
        ksort($this->tadPerPeriod);
        $previous = null;

        foreach ($this->tadPerPeriod as $period => $count) {
            if ($previous !== null && abs($count / $previous - 1) > 0.5) {
                [$year, $month] = explode('-', $period);
                $label = Month::fromNumber((int) $month)->label();

                $issues->warning(self::TAD_SHEET, "TAD {$label} {$year} berubah lebih dari 50%: dari {$previous} menjadi {$count}.");
            }

            $previous = $count;
        }
    }

    private function activate(Import $import, IssueLog $issues): void
    {
        DB::transaction(function () use ($import, $issues): void {
            $this->mapLobs->handle($import, $issues);

            Import::query()->active()->whereKeyNot($import->id)->update(['status' => ImportStatus::Superseded]);

            $import->update(['status' => ImportStatus::Active, 'progress' => 100, 'finished_at' => now()]);
            $issues->save($import);
        });

        // The new data is already in use, so leftovers of the old data must not fail the import.
        rescue(fn () => Import::query()
            ->where('status', ImportStatus::Superseded)
            ->where(fn (Builder $query) => $query->whereHas('finances')->orWhereHas('closingTads'))
            ->get()
            ->each(fn (Import $old) => $this->discard($old)));
    }

    private function reject(Import $import, IssueLog $issues): void
    {
        $this->discard($import);
        $issues->save($import);
        $import->update(['status' => ImportStatus::Failed, 'finished_at' => now()]);
    }

    private function tadProgress(int $count): int
    {
        return min(94, 10 + intdiv($count, 2000));
    }

    /**
     * @return list<mixed>
     */
    private function values(Row $row): array
    {
        $values = [];

        foreach ($row->cells as $index => $cell) {
            $value = $cell instanceof FormulaCell ? $cell->getComputedValue() : $cell->getValue();

            for ($missing = count($values); $missing < $index; $missing++) {
                $values[] = null;
            }

            $values[] = $value;
        }

        return $values;
    }

    private function text(mixed $value): string
    {
        if ($value === null || $value instanceof DateTimeInterface || ! is_scalar($value)) {
            return '';
        }

        return trim((string) preg_replace('/[\s\x{00A0}]+/u', ' ', (string) $value));
    }

    private function year(mixed $value): ?int
    {
        $text = $this->text($value);

        return preg_match('/^20\d{2}$/', $text) === 1 ? (int) $text : null;
    }

    private function decimal(int|float|string $value): string
    {
        $text = is_string($value) ? $value : (string) json_encode($value);

        // Very small or large numbers are written with an exponent, which the database would not accept.
        return stripos($text, 'e') === false ? $text : number_format((float) $text, 10, '.', '');
    }
}
