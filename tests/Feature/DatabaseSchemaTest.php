<?php

use App\Models\Import;
use App\Models\ImportIssue;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Schema;

test('master finance columns follow the excel header order', function () {
    $months = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
    $monthColumns = collect($months)
        ->flatMap(fn (string $month) => ["{$month}_target", "{$month}_actual", "{$month}_ach_mtd"])
        ->all();

    expect(Schema::getColumnListing('master_finances'))->toBe([
        'id', 'import_id', 'row_number', 'tahun', 'list', 'target_yearly', ...$monthColumns,
    ]);
});

test('master closing tad columns follow the excel header order', function () {
    expect(Schema::getColumnListing('master_closing_tads'))->toBe([
        'id', 'import_id', 'row_number',
        'tahun', 'periode', 'simid', 'status_pegawai', 'employee_name', 'klien', 'cabang_klien', 'job',
        'klien_assignment', 'company', 'area', 'region', 'group_klien', 'jenis_kontrak', 'penanganan',
        'lob', 'status_kontrak', 'transaksi_tad', 'lob_new',
    ]);
});

test('a finance label can only appear once per year in an import', function () {
    $finance = MasterFinance::factory()->create();

    expect(fn () => MasterFinance::factory()->for($finance->import)->create([
        'tahun' => $finance->tahun,
        'list' => $finance->list,
    ]))->toThrow(UniqueConstraintViolationException::class);
});

test('a finance label can appear again in another year', function () {
    $finance = MasterFinance::factory()->create(['tahun' => 2025]);

    MasterFinance::factory()->for($finance->import)->create(['tahun' => 2026, 'list' => $finance->list]);

    expect($finance->import->finances)->toHaveCount(2);
});

test('a simid can only appear once per period in an import', function () {
    $tad = MasterClosingTad::factory()->create();

    expect(fn () => MasterClosingTad::factory()->for($tad->import)->create([
        'tahun' => $tad->tahun,
        'periode' => $tad->periode,
        'simid' => $tad->simid,
    ]))->toThrow(UniqueConstraintViolationException::class);
});

test('a simid can appear again in another period', function () {
    $tad = MasterClosingTad::factory()->create(['periode' => 'JANUARI']);

    MasterClosingTad::factory()->for($tad->import)->create(['periode' => 'FEBRUARI', 'simid' => $tad->simid]);

    expect($tad->import->closingTads)->toHaveCount(2);
});

test('deleting an import removes its data', function () {
    $import = Import::factory()
        ->has(ImportIssue::factory(), 'issues')
        ->has(MasterFinance::factory(), 'finances')
        ->has(MasterClosingTad::factory(), 'closingTads')
        ->create();

    $import->delete();

    $this->assertDatabaseEmpty('import_issues');
    $this->assertDatabaseEmpty('master_finances');
    $this->assertDatabaseEmpty('master_closing_tads');
});

test('a user who owns an import cannot be deleted', function () {
    $import = Import::factory()->create();

    expect(fn () => $import->user->delete())->toThrow(QueryException::class);
});

test('a lob that still has a mapping cannot be deleted', function () {
    $mapping = LobMapping::factory()->create();

    expect(fn () => $mapping->lob->delete())->toThrow(QueryException::class);
});

test('the active scope only returns the import shown on the dashboard', function () {
    Import::factory()->create();
    $active = Import::factory()->active()->create();

    expect(Import::active()->pluck('id')->all())->toBe([$active->id]);
});

test('money keeps its precision beyond trillions of rupiah', function () {
    $finance = MasterFinance::factory()->create(['desember_actual' => '405123456789012.1234567891']);

    expect($finance->refresh()->desember_actual)->toEqual('405123456789012.1234567891');
})->skip(fn () => Schema::getConnection()->getDriverName() === 'sqlite', 'SQLite stores decimals as floats.');

test('employee names are hidden when tad rows are serialized', function () {
    expect(MasterClosingTad::factory()->make()->toArray())->not->toHaveKey('employee_name');
});

test('a user is active until a deactivation date is set', function () {
    expect(User::factory()->make()->isActive())->toBeTrue()
        ->and(User::factory()->deactivated()->make()->isActive())->toBeFalse();
});
