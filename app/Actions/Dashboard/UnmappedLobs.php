<?php

namespace App\Actions\Dashboard;

use App\Enums\LobMappingSheet;
use App\Models\Import;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use Illuminate\Support\Facades\Cache;

class UnmappedLobs
{
    /**
     * LOB NEW values of the active import that belong to no LOB yet.
     *
     * @return list<array{name: string, rows: int, years: list<int>}>
     */
    public function get(): array
    {
        return once(fn (): array => $this->find());
    }

    /**
     * @return list<array{name: string, rows: int, years: list<int>}>
     */
    private function find(): array
    {
        $import = Import::active()->latest('id')->first();

        if ($import === null) {
            return [];
        }

        $mapped = LobMapping::where('sheet', LobMappingSheet::Tad)
            ->pluck('source_value')
            ->map(fn (string $value) => mb_strtolower($value))
            ->all();

        return array_values(array_filter(
            $this->names($import),
            fn (array $item) => ! in_array(mb_strtolower($item['name']), $mapped, true),
        ));
    }

    /**
     * @return list<array{name: string, rows: int, years: list<int>}>
     */
    private function names(Import $import): array
    {
        return Cache::rememberForever("lob-mappings.names.{$import->id}", fn (): array => array_values(
            MasterClosingTad::query()
                ->whereBelongsTo($import)
                ->where('lob_new', '!=', '')
                ->groupBy('lob_new', 'tahun')
                ->selectRaw('lob_new, tahun, count(*) as total')
                ->toBase()
                ->get()
                ->groupBy('lob_new')
                ->map(fn ($rows, $name) => [
                    'name' => (string) $name,
                    'rows' => (int) $rows->sum('total'),
                    'years' => array_values($rows->pluck('tahun')->map(fn (mixed $year) => (int) $year)->sort()->all()),
                ])
                ->all(),
        ));
    }
}
