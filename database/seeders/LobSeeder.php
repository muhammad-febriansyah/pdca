<?php

namespace Database\Seeders;

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Models\Lob;
use App\Models\LobMapping;
use Illuminate\Database\Seeder;

class LobSeeder extends Seeder
{
    /**
     * The initial LOBs, with their label in MASTER FINANCE and their LOB NEW values in MASTER CLOSING TAD.
     *
     * @var list<array{code: string, name: string, finance: string|null, tad: list<string>}>
     */
    private const array LOBS = [
        ['code' => 'CCCM', 'name' => 'CCCM', 'finance' => 'CCCM', 'tad' => ['LOB CCCM']],
        ['code' => 'MSM LO', 'name' => 'MSM LO', 'finance' => 'MSM LO', 'tad' => ['LOB MSM FIF', 'MSM Labour']],
        ['code' => 'MSM BPO', 'name' => 'MSM BPO', 'finance' => 'MSM BPO', 'tad' => ['MSM BPO & GOV']],
        ['code' => 'SALES', 'name' => 'Sales', 'finance' => 'SALES', 'tad' => ['LOB-SL']],
        ['code' => 'SM', 'name' => 'SM', 'finance' => 'SM', 'tad' => ['LOB SM']],
        ['code' => 'JAGOTI', 'name' => 'JAGOTI', 'finance' => null, 'tad' => []],
        ['code' => 'SECURITY', 'name' => 'Security', 'finance' => null, 'tad' => []],
    ];

    /**
     * Seed the LOBs and their mappings without overwriting changes made by users.
     */
    public function run(): void
    {
        foreach (self::LOBS as $index => $data) {
            $lob = Lob::firstOrCreate(['code' => $data['code']], [
                'name' => $data['name'],
                'color' => 'chart-'.($index + 1),
                'sort_order' => $index + 1,
            ]);

            if ($data['finance'] !== null) {
                foreach ($this->financeLabels($data['finance']) as $metric => $label) {
                    $this->map($lob, LobMappingSheet::Finance, LobMetric::from($metric), $label);
                }
            }

            foreach ($data['tad'] as $lobNew) {
                $this->map($lob, LobMappingSheet::Tad, LobMetric::Tad, $lobNew);
            }
        }
    }

    /**
     * @return array<string, string>
     */
    private function financeLabels(string $name): array
    {
        return [
            LobMetric::Revenue->value => "Revenue Total LOB {$name}",
            LobMetric::GrossMargin->value => "Gross Margin Total LOB {$name}",
            LobMetric::Opex->value => "Opex Total LOB {$name}",
            LobMetric::GrossProfit->value => "Gross Profit Total LOB {$name}",
        ];
    }

    private function map(Lob $lob, LobMappingSheet $sheet, LobMetric $metric, string $sourceValue): void
    {
        LobMapping::firstOrCreate([
            'sheet' => $sheet,
            'metric' => $metric,
            'source_value' => $sourceValue,
        ], ['lob_id' => $lob->id]);
    }
}
