<?php

use App\Models\Import;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('finance shows one row per year and month of the chosen label', function () {
    $import = Import::factory()->active()->create();
    MasterFinance::factory()->for($import)->create(['list' => 'Cashflow', 'tahun' => 2025]);
    MasterFinance::factory()->for($import)->create(['list' => 'Cashflow', 'tahun' => 2026]);
    MasterFinance::factory()->for($import)->create(['list' => 'Judul saja', 'target_yearly' => null]);

    $this->actingAs(User::factory()->create())
        ->get(route('details.index', ['list' => 'Cashflow']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('finance.list', 'Cashflow')
            ->where('finance.isMoney', false)
            ->where('finance.labels', ['Cashflow'])
            ->has('finance.rows', 24)
            ->where('finance.rows.0.month', 'Januari')));
});

test('tad rows never contain the employee name', function () {
    $import = Import::factory()->active()->create();
    MasterClosingTad::factory()->for($import)->create(['employee_name' => 'Nama Rahasia']);

    $this->actingAs(User::factory()->create())
        ->get(route('details.index', ['tab' => 'tad']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->has('tad.rows.data', 1)
            ->missing('tad.rows.data.0.employee_name')));
});

test('tad rows are filtered on the server', function (array $query, array $expected) {
    $import = Import::factory()->active()->create();
    MasterClosingTad::factory()->for($import)->create(['simid' => 'A1', 'tahun' => 2025, 'periode' => 'APRIL']);
    MasterClosingTad::factory()->for($import)->create(['simid' => 'B2', 'tahun' => 2025, 'periode' => 'JANUARI', 'lob_new' => 'LOB-SL', 'status_pegawai' => 'Proses Kontrak']);
    MasterClosingTad::factory()->for($import)->create(['simid' => 'C3', 'tahun' => 2026, 'periode' => 'JANUARI', 'area' => 'BALI', 'region' => 'REGIONAL 3']);
    MasterClosingTad::factory()->create(['simid' => 'LAIN']);

    $this->actingAs(User::factory()->create())
        ->get(route('details.index', ['tab' => 'tad', ...$query]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('tad.rows.data', fn ($rows) => $rows->pluck('simid')->all() === $expected)));
})->with([
    'newest period first, by month' => [[], ['C3', 'A1', 'B2']],
    'oldest period first' => [['sort' => 'periode', 'direction' => 'asc'], ['B2', 'A1', 'C3']],
    'sorted by simid' => [['sort' => 'simid', 'direction' => 'desc'], ['C3', 'B2', 'A1']],
    'column outside the allow list' => [['sort' => 'employee_name'], ['C3', 'A1', 'B2']],
    'search' => [['search' => 'b2'], ['B2']],
    'year' => [['tahun' => '2026'], ['C3']],
    'period' => [['periode' => 'APRIL'], ['A1']],
    'lob' => [['lob_new' => 'LOB-SL'], ['B2']],
    'status' => [['status' => 'Proses Kontrak'], ['B2']],
    'area' => [['area' => 'BALI'], ['C3']],
    'region' => [['region' => 'REGIONAL 3'], ['C3']],
]);

test('the page size is limited', function (int $requested, int $used) {
    MasterClosingTad::factory()->for(Import::factory()->active())->create();

    $this->actingAs(User::factory()->create())
        ->get(route('details.index', ['tab' => 'tad', 'per_page' => $requested]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload->where('tad.rows.per_page', $used)));
})->with(['allowed' => [100, 100], 'too large' => [100000, 25]]);

test('the tad export follows the filter and leaves out the employee name', function () {
    $import = Import::factory()->active()->create();
    MasterClosingTad::factory()->for($import)->create(['simid' => 'A1', 'employee_name' => 'Nama Rahasia', 'job' => '=HYPERLINK("http://contoh.test")']);
    MasterClosingTad::factory()->for($import)->create(['simid' => 'B2', 'lob_new' => 'LOB-SL']);

    $csv = $this->actingAs(User::factory()->create())
        ->get(route('details.export', ['tab' => 'tad', 'lob_new' => 'LOB CCCM']))
        ->assertOk()
        ->streamedContent();

    expect($csv)->toContain('A1')
        ->toContain("'=HYPERLINK")
        ->not->toContain('B2')
        ->not->toContain('Nama Rahasia')
        ->not->toContain('EMPLOYEE_NAME');
});

test('the finance export follows the chosen label and year', function () {
    $import = Import::factory()->active()->create();
    MasterFinance::factory()->for($import)->create(['list' => 'Cashflow', 'tahun' => 2025]);
    MasterFinance::factory()->for($import)->create(['list' => 'Cashflow', 'tahun' => 2026]);

    $csv = $this->actingAs(User::factory()->create())
        ->get(route('details.export', ['tab' => 'finance', 'list' => 'Cashflow', 'years' => '2026']))
        ->streamedContent();

    expect(substr_count(trim($csv), "\n"))->toBe(12)
        ->and($csv)->toContain('2026')->not->toContain(';2025;');
});
