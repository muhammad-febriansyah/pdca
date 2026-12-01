<?php

namespace App\Actions\Imports;

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;

/**
 * Connects LOB names found in the workbook to the LOBs of the dashboard. Only
 * exact names are matched; mappings that already exist are never changed.
 */
class MapLobs
{
    /** Looks like the parent of MSM BPO and MSM LO, so counting it would double the figures. */
    private const array EXCLUDED = ['MSM'];

    private const int PALETTE_SIZE = 8;

    private const int CODE_LIMIT = 50;

    private const int LAST_POSITION = 255;

    public function handle(Import $import, IssueLog $issues): void
    {
        $this->mapFinance($import, $issues);
        $this->mapTad($import, $issues);
    }

    private function mapFinance(Import $import, IssueLog $issues): void
    {
        $known = $this->known(LobMappingSheet::Finance);
        $lobs = $this->lobs();

        $labels = $import->finances()
            ->withFigures()
            ->distinct()
            ->pluck('list');

        foreach ($labels as $label) {
            if (preg_match('/^(Revenue|Gross Margin|Opex|Gross Profit) Total LOB (.+)$/i', $label, $match) !== 1) {
                continue;
            }

            $code = $this->code($match[2]);

            if (in_array($code, self::EXCLUDED, true)) {
                $issues->warning(ImportWorkbook::FINANCE_SHEET, "\"{$label}\" berisi angka, tetapi tidak dihitung sebagai LOB.", column: 'List');

                continue;
            }

            if (isset($known[mb_strtolower($label)])) {
                continue;
            }

            if (mb_strlen($code) > self::CODE_LIMIT) {
                $issues->warning(ImportWorkbook::FINANCE_SHEET, 'Nama LOB "'.mb_substr($code, 0, self::CODE_LIMIT).'…" terlalu panjang, jadi tidak dipetakan.', column: 'List');

                continue;
            }

            if (! isset($lobs[$code])) {
                $lobs[$code] = $this->createLob($code);
                $issues->warning(ImportWorkbook::FINANCE_SHEET, "LOB baru \"{$code}\" dibuat otomatis.", column: 'List');
            }

            LobMapping::create([
                'lob_id' => $lobs[$code]->id,
                'sheet' => LobMappingSheet::Finance,
                'metric' => LobMetric::from(str_replace(' ', '_', mb_strtolower($match[1]))),
                'source_value' => $label,
            ]);

            $issues->warning(ImportWorkbook::FINANCE_SHEET, "\"{$label}\" dipetakan otomatis ke {$lobs[$code]->name}.", column: 'List');
        }

        $present = array_map(mb_strtolower(...), $labels->all());

        foreach ($known as $label => $original) {
            if (! in_array($label, $present, true)) {
                $issues->warning(ImportWorkbook::FINANCE_SHEET, "\"{$original}\" ada di mapping, tetapi tidak ditemukan di sheet.", column: 'List');
            }
        }
    }

    private function mapTad(Import $import, IssueLog $issues): void
    {
        $known = $this->known(LobMappingSheet::Tad);
        $lobs = $this->lobs();

        foreach ($import->closingTads()->distinct()->pluck('lob_new') as $lobNew) {
            if ($lobNew === '' || isset($known[mb_strtolower($lobNew)])) {
                continue;
            }

            $code = (string) preg_replace('/^LOB /', '', $this->code($lobNew));

            if (! isset($lobs[$code])) {
                $issues->warning(ImportWorkbook::TAD_SHEET, "LOB NEW \"{$lobNew}\" belum dipetakan.", column: 'LOB NEW');

                continue;
            }

            LobMapping::create([
                'lob_id' => $lobs[$code]->id,
                'sheet' => LobMappingSheet::Tad,
                'metric' => LobMetric::Tad,
                'source_value' => $lobNew,
            ]);

            $issues->warning(ImportWorkbook::TAD_SHEET, "LOB NEW \"{$lobNew}\" dipetakan otomatis ke {$lobs[$code]->name}.", column: 'LOB NEW');
        }
    }

    private function createLob(string $code): Lob
    {
        $order = (int) Lob::max('sort_order') + 1;

        return Lob::create([
            'code' => $code,
            'name' => $code,
            'color' => 'chart-'.(($order - 1) % self::PALETTE_SIZE + 1),
            'sort_order' => min($order, self::LAST_POSITION),
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function known(LobMappingSheet $sheet): array
    {
        return LobMapping::where('sheet', $sheet)
            ->pluck('source_value')
            ->mapWithKeys(fn (string $value) => [mb_strtolower($value) => $value])
            ->all();
    }

    /**
     * @return array<string, Lob>
     */
    private function lobs(): array
    {
        return Lob::all()->keyBy(fn (Lob $lob) => $this->code($lob->code))->all();
    }

    private function code(string $name): string
    {
        return mb_strtoupper(trim((string) preg_replace('/\s+/', ' ', $name)));
    }
}
