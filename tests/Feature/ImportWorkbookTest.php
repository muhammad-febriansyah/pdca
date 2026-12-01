<?php

use App\Actions\Imports\ImportWorkbook;
use App\Enums\ImportStatus;
use App\Enums\LobMappingSheet;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use Database\Seeders\LobSeeder;
use Tests\Support\Workbook;

beforeEach(function () {
    $this->runImport = function (Workbook $workbook): Import {
        $import = Import::factory()->create();
        $path = $workbook->save();

        app(ImportWorkbook::class)->handle($import, $path);
        unlink($path);

        return $import->refresh();
    };
});

test('a valid workbook becomes the active import', function () {
    $import = ($this->runImport)((new Workbook)->tad(['SIMID' => 'PEG-X', 'Klien Assignment' => 'Proyek A']));

    expect($import->status)->toBe(ImportStatus::Active)
        ->and($import->progress)->toBe(100)
        ->and($import->finance_row_count)->toBe(4)
        ->and($import->tad_row_count)->toBe(2);

    $finance = MasterFinance::where('list', 'Revenue Company Total')->sole();
    $tad = MasterClosingTad::where('simid', 'PEG-X')->sole();

    expect((float) $finance->januari_target)->toBe(800.0)
        ->and((float) $finance->desember_actual)->toBe(1000.0)
        ->and((float) $finance->maret_ach_mtd)->toBe(1.25)
        ->and((float) $finance->target_yearly)->toBe(9600.0)
        ->and($tad->employee_name)->toBe('Nama Karyawan')
        ->and($tad->klien_assignment)->toBe('Proyek A');
});

test('every year block becomes its own row', function () {
    ($this->runImport)(new Workbook([2027, 2028]));

    expect(MasterFinance::where('list', 'Opex Company Total')->orderBy('tahun')->pluck('tahun')->all())->toBe([2027, 2028]);
});

test('blank rows and stray cells are ignored', function () {
    $workbook = new Workbook;
    $workbook->sheets['MASTER FINANCE'][] = [null, null, null, 1.05];
    $workbook->sheets['MASTER CLOSING TAD'][] = [...array_fill(0, 18, null), 'LOB MSM FIF'];

    $import = ($this->runImport)($workbook);

    expect($import->status)->toBe(ImportStatus::Active)
        ->and($import->finance_row_count)->toBe(4)
        ->and($import->tad_row_count)->toBe(1);
});

test('text is trimmed and the period is normalized', function () {
    ($this->runImport)((new Workbook)->tad(['SIMID' => ' PEG-X ', 'PERIODE' => 'Februari', 'AREA' => "NUSA\u{00A0}TENGGARA"]));

    $tad = MasterClosingTad::where('simid', 'PEG-X')->sole();

    expect($tad->periode)->toBe('FEBRUARI')
        ->and($tad->area)->toBe('NUSA TENGGARA');
});

test('a new import replaces the previous data', function () {
    $first = ($this->runImport)(new Workbook);
    $second = ($this->runImport)((new Workbook)->tad());

    expect($first->refresh()->status)->toBe(ImportStatus::Superseded)
        ->and($second->status)->toBe(ImportStatus::Active)
        ->and($first->finances()->count())->toBe(0)
        ->and($first->closingTads()->count())->toBe(0)
        ->and($second->closingTads()->count())->toBe(2);
});

test('an invalid workbook leaves the active data untouched', function (Closure $break, string $message) {
    $active = ($this->runImport)(new Workbook);
    $workbook = new Workbook;
    $break($workbook);

    $failed = ($this->runImport)($workbook);

    expect($failed->status)->toBe(ImportStatus::Failed)
        ->and($failed->issues->pluck('message')->implode('|'))->toContain($message)
        ->and($failed->finances()->count())->toBe(0)
        ->and($failed->closingTads()->count())->toBe(0)
        ->and($active->refresh()->status)->toBe(ImportStatus::Active)
        ->and($active->finances()->count())->toBe(4);
})->with([
    'missing sheet' => [function (Workbook $workbook) {
        unset($workbook->sheets['MASTER CLOSING TAD']);
    }, 'Sheet MASTER CLOSING TAD tidak ditemukan'],
    'wrong finance header' => [function (Workbook $workbook) {
        $workbook->sheets['MASTER FINANCE'][1][2] = 'Salah';
    }, 'Header "Januari Target" tahun 2025 tidak ditemukan'],
    'wrong tad header' => [function (Workbook $workbook) {
        $workbook->sheets['MASTER CLOSING TAD'][0][2] = 'NIK';
    }, 'Header "SIMID" tidak ditemukan'],
    'missing company total' => [function (Workbook $workbook) {
        array_splice($workbook->sheets['MASTER FINANCE'], 2, 1);
    }, 'Baris "Revenue Company Total" tidak ditemukan'],
    'finance value is text' => [fn (Workbook $workbook) => $workbook->finance('Revenue Total LOB CCCM', 'abc'), 'bukan angka'],
    'duplicate finance label' => [fn (Workbook $workbook) => $workbook->finance('Opex Company Total', 1), 'muncul lebih dari satu kali'],
    'blank simid' => [fn (Workbook $workbook) => $workbook->tad(['SIMID' => null]), 'SIMID kosong'],
    'invalid year' => [fn (Workbook $workbook) => $workbook->tad(['TAHUN' => 'abcd']), 'Tahun tidak valid'],
    'invalid period' => [fn (Workbook $workbook) => $workbook->tad(['PERIODE' => 'JANUARY']), 'Periode bukan nama bulan'],
    'duplicate simid in a period' => [fn (Workbook $workbook) => $workbook->tad(['SIMID' => 'SAMA'])->tad(['SIMID' => 'sama']), 'SIMID ganda'],
    'empty tad sheet' => [function (Workbook $workbook) {
        $workbook->sheets['MASTER CLOSING TAD'] = [Workbook::TAD_HEADER];
    }, 'Sheet tidak berisi data'],
]);

test('a headcount that changes by more than half is only a warning', function () {
    $import = ($this->runImport)((new Workbook)->tad(['PERIODE' => 'FEBRUARI'])->tad(['PERIODE' => 'FEBRUARI']));

    expect($import->status)->toBe(ImportStatus::Active)
        ->and($import->issues->pluck('message')->implode('|'))->toContain('TAD Februari 2025 berubah lebih dari 50%: dari 1 menjadi 2.');
});

test('exact lob names are mapped automatically', function () {
    $this->seed(LobSeeder::class);

    ($this->runImport)((new Workbook)->finance('Revenue Total LOB JAGOTI', 50)->tad(['LOB NEW' => 'LOB JAGOTI']));

    $mappings = LobMapping::whereRelation('lob', 'code', 'JAGOTI')->get();

    expect($mappings->pluck('source_value')->sort()->values()->all())->toBe(['LOB JAGOTI', 'Revenue Total LOB JAGOTI']);
});

test('a new finance lob is created and reported', function () {
    $this->seed(LobSeeder::class);

    $import = ($this->runImport)((new Workbook)->finance('Revenue Total LOB Logistik', 50));

    $lob = Lob::where('code', 'LOGISTIK')->sole();

    expect($lob->sort_order)->toBe(8)
        ->and($lob->color)->toBe('chart-8')
        ->and($import->issues->pluck('message')->implode('|'))->toContain('LOB baru "LOGISTIK" dibuat otomatis');
});

test('an unknown tad lob is reported but never created', function () {
    $this->seed(LobSeeder::class);

    $import = ($this->runImport)((new Workbook)->tad(['LOB NEW' => 'LOB-JGT']));

    expect($import->issues->pluck('message')->implode('|'))->toContain('LOB NEW "LOB-JGT" belum dipetakan');
    $this->assertDatabaseMissing('lob_mappings', ['source_value' => 'LOB-JGT']);
    $this->assertDatabaseCount('lobs', 7);
});

test('the msm parent is never mapped, even when it has figures', function () {
    $this->seed(LobSeeder::class);

    $import = ($this->runImport)((new Workbook)->finance('Revenue Total LOB MSM', 50));

    expect($import->issues->pluck('message')->implode('|'))->toContain('tetapi tidak dihitung sebagai LOB');
    $this->assertDatabaseMissing('lobs', ['code' => 'MSM']);
});

test('mappings chosen by users survive an import', function () {
    $this->seed(LobSeeder::class);
    $sales = Lob::where('code', 'SALES')->sole();
    $mapping = LobMapping::where('sheet', LobMappingSheet::Tad)->where('source_value', 'LOB CCCM')->sole();
    $mapping->update(['lob_id' => $sales->id]);

    ($this->runImport)(new Workbook);

    expect($mapping->refresh()->lob_id)->toBe($sales->id);
});

test('a failed import creates no lob', function () {
    $this->seed(LobSeeder::class);

    ($this->runImport)((new Workbook)->finance('Revenue Total LOB Logistik', 50)->tad(['SIMID' => null]));

    $this->assertDatabaseMissing('lobs', ['code' => 'LOGISTIK']);
});

test('a finance lob whose name cannot be a code is only reported', function () {
    $name = str_repeat('Panjang ', 8);

    $import = ($this->runImport)((new Workbook)->finance("Revenue Total LOB {$name}", 50));

    expect($import->status)->toBe(ImportStatus::Active)
        ->and($import->issues->pluck('message')->implode('|'))->toContain('terlalu panjang');
    $this->assertDatabaseCount('lobs', 0);
});

test('a label as long as its column is imported and one longer is refused', function (int $length, ImportStatus $status) {
    $import = ($this->runImport)((new Workbook)->finance(str_pad('Revenue Total LOB ', $length, 'x'), 50));

    expect($import->status)->toBe($status)
        ->and($import->issues->max(fn ($issue) => mb_strlen($issue->message)))->toBeLessThanOrEqual(255);
})->with([[255, ImportStatus::Active], [256, ImportStatus::Failed]]);

test('a new lob still fits when the last position is taken', function () {
    Lob::factory()->create(['code' => 'AKHIR', 'sort_order' => 255]);

    ($this->runImport)((new Workbook)->finance('Revenue Total LOB Logistik', 50));

    expect(Lob::where('code', 'LOGISTIK')->sole()->sort_order)->toBe(255);
});

test('data left behind by an earlier import is removed', function () {
    $old = Import::factory()->create(['status' => ImportStatus::Superseded]);
    MasterClosingTad::factory()->for($old)->create();

    ($this->runImport)(new Workbook);

    expect($old->closingTads()->count())->toBe(0);
});
