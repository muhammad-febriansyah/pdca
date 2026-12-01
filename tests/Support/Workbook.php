<?php

namespace Tests\Support;

use App\Enums\Month;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;

/**
 * Builds a workbook shaped like the one the company uploads.
 */
class Workbook
{
    public const array TAD_HEADER = [
        'TAHUN', 'PERIODE', 'SIMID', 'status_pegawai', 'EMPLOYEE_NAME', 'klien', 'cabang_klien', 'job', 'Klien Assignment', 'company',
        'AREA', 'REGION', 'Group klien', 'jenis_kontrak', 'PENANGANAN', 'LOB', 'Status Kontrak', 'TRANSAKSI TAD', 'LOB NEW',
    ];

    /** @var array<string, list<list<mixed>>> */
    public array $sheets = [];

    /**
     * @param  list<int>  $years
     */
    public function __construct(array $years = [2025])
    {
        $this->sheets = [
            'MASTER FINANCE' => [$this->yearRow($years), $this->financeHeader($years)],
            'MASTER CLOSING TAD' => [self::TAD_HEADER],
            'Pivot PKS' => [['diabaikan']],
        ];

        foreach (['Revenue' => 1000, 'Gross Margin' => 100, 'Opex' => 40, 'Gross Profit' => 60] as $name => $value) {
            $this->finance("{$name} Company Total", $value, count($years));
        }

        $this->tad();
    }

    /**
     * Every month has the given actual and a target of 80% of it.
     */
    public function finance(string $label, int|float|string|null $actual, int $years = 1): self
    {
        $block = [is_numeric($actual) ? $actual * 0.8 * 12 : null];

        foreach (Month::cases() as $month) {
            array_push($block, is_numeric($actual) ? $actual * 0.8 : null, $actual, is_numeric($actual) ? 1.25 : null);
        }

        $this->sheets['MASTER FINANCE'][] = [$label, ...array_merge(...array_fill(0, $years, $block))];

        return $this;
    }

    /**
     * @param  array<string, mixed>  $values
     */
    public function tad(array $values = []): self
    {
        static $sequence = 0;

        $defaults = array_combine(self::TAD_HEADER, [
            2025, 'JANUARI', 'PEG'.(++$sequence), 'AKTIF', 'Nama Karyawan', 'COM', 'COFI JAKARTA', 'AGENT', null, 'PT. ABC',
            'JAKARTA', 'REGIONAL 1', 'OTC', 'PKWT', 'HO TO HO', 'LOB CCCM', 'New Hire', 'AKTIF', 'LOB CCCM',
        ]);

        $this->sheets['MASTER CLOSING TAD'][] = array_values([...$defaults, ...$values]);

        return $this;
    }

    public function save(): string
    {
        $path = tempnam(sys_get_temp_dir(), 'workbook').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        $isFirst = true;

        foreach ($this->sheets as $name => $rows) {
            $sheet = $isFirst ? $writer->getCurrentSheet() : $writer->addNewSheetAndMakeItCurrent();
            $sheet->setName($name);
            $isFirst = false;

            foreach ($rows as $row) {
                $writer->addRow(Row::fromValues($row));
            }
        }

        $writer->close();

        return $path;
    }

    /**
     * @param  list<int>  $years
     * @return list<mixed>
     */
    private function yearRow(array $years): array
    {
        return [null, ...array_merge(...array_map(fn (int $year) => [$year, ...array_fill(0, 36, null)], $years))];
    }

    /**
     * @param  list<int>  $years
     * @return list<string>
     */
    private function financeHeader(array $years): array
    {
        $block = ['Target Yearly'];

        foreach (Month::cases() as $month) {
            array_push($block, "{$month->label()} Target", "{$month->label()} Actual", "{$month->label()} Ach MTD");
        }

        return ['List', ...array_merge(...array_fill(0, count($years), $block))];
    }
}
