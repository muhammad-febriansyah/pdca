<?php

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Enums\Month;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use App\Models\MasterFinance;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-12-01');

    $this->finance = function (Import $import, string $list, int $year, float $actual, float $target): void {
        $values = collect(Month::cases())->flatMap(fn (Month $month) => [
            "{$month->value}_actual" => $actual,
            "{$month->value}_target" => $target,
            "{$month->value}_ach_mtd" => $actual / $target,
        ])->all();

        MasterFinance::factory()->for($import)->create(['list' => $list, 'tahun' => $year, ...$values]);
    };

    $this->data = function (): Import {
        $import = Import::factory()->active()->create();

        foreach ([2025 => 1.0, 2026 => 1.1, 2027 => 2.0] as $year => $factor) {
            ($this->finance)($import, 'Revenue Company Total', $year, 100 * $factor, 80);
            ($this->finance)($import, 'Gross Margin Company Total', $year, 30 * $factor, 30);
            ($this->finance)($import, 'Opex Company Total', $year, $year === 2026 ? 22 : 10, 8);
            ($this->finance)($import, 'Gross Profit Company Total', $year, 10, 10);
            ($this->finance)($import, 'Revenue Total LOB CCCM', $year, 40 * $factor, 50);
        }

        $lob = Lob::factory()->create(['code' => 'CCCM', 'name' => 'CCCM', 'sort_order' => 1]);
        Lob::factory()->create(['code' => 'JAGOTI', 'name' => 'JAGOTI', 'sort_order' => 2]);
        LobMapping::factory()->for($lob)->create(['sheet' => LobMappingSheet::Finance, 'metric' => LobMetric::Revenue, 'source_value' => 'Revenue Total LOB CCCM']);
        LobMapping::factory()->for($lob)->create(['source_value' => 'LOB CCCM']);

        return $import;
    };
});

test('guests are redirected to the login page', function (string $route) {
    $this->get(route($route))->assertRedirect(route('login'));
})->with(['dashboard', 'lob-performance', 'trends', 'details.index', 'details.export', 'imports.index', 'lob-mappings.index', 'users.index', 'site-settings.edit']);

test('every page opens while nothing has been imported', function (string $route) {
    $this->actingAs(User::factory()->create())->get(route($route))->assertOk();
})->with(['dashboard', 'lob-performance', 'trends', 'details.index', 'imports.index', 'lob-mappings.index', 'users.index', 'site-settings.edit', 'profile.edit']);

test('kpis are year to date totals compared with the first selected year', function () {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2025,2026', 'month' => 6]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('filter.years', [2025, 2026])
            ->where('filter.month', 6)
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('report.kpis.0.key', 'revenue')
                ->where('report.kpis.0.value', fn ($value) => abs($value - 660) < 0.001)
                ->where('report.kpis.0.target', fn ($value) => abs($value - 480) < 0.001)
                ->where('report.kpis.0.achievement', fn ($value) => abs($value - 1.375) < 0.001)
                ->where('report.kpis.0.change', fn ($value) => abs($value - 0.1) < 0.001)
                ->where('report.kpis.0.history.0.value', fn ($value) => abs($value - 600) < 0.001)
                ->has('report.trend.revenue.0.values', 6)));
});

test('cost is opex over revenue and changes in percentage points', function () {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2025,2026']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.kpis.3.key', 'cost')
            ->where('report.kpis.3.value', fn ($value) => abs($value - 0.2) < 0.001)
            ->where('report.kpis.3.change', fn ($value) => abs($value - 0.1) < 0.001)
            ->where('report.kpis.3.lowerIsBetter', true)));
});

test('tad counts active people in the selected month only', function () {
    $import = ($this->data)();
    MasterClosingTad::factory()->for($import)->count(3)->create(['tahun' => 2026, 'periode' => 'MEI']);
    MasterClosingTad::factory()->for($import)->count(2)->create(['tahun' => 2026, 'periode' => 'JUNI']);
    MasterClosingTad::factory()->for($import)->create(['tahun' => 2026, 'periode' => 'JUNI', 'lob_new' => 'LOB-X']);
    MasterClosingTad::factory()->for($import)->create(['tahun' => 2026, 'periode' => 'JUNI', 'status_pegawai' => 'Proses Kontrak']);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2026', 'month' => 6]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.kpis.2.value', 3)
            ->where('report.kpis.2.target', null)
            ->where('report.lobs.0.tad', 2)
            ->where('report.lobs.1.tad', null)));
});

test('revenue outside every lob is shown as the rest', function () {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2026']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.contribution.items.0.share', fn ($value) => abs($value - 0.4) < 0.001)
            ->where('report.contribution.items.1.name', 'Lainnya')
            ->where('report.contribution.items.1.share', fn ($value) => abs($value - 0.6) < 0.001)));
});

test('the filter only accepts years and months that exist', function (array $query, array $years, int $month) {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', $query))
        ->assertInertia(fn (Assert $page) => $page->where('filter.years', $years)->where('filter.month', $month));
})->with([
    'default leaves out projections' => [[], [2025, 2026], 12],
    'unknown year' => [['years' => '1999'], [2025, 2026], 12],
    'mixed and unordered' => [['years' => '2027,abc,2025', 'month' => 3], [2025, 2027], 3],
    'month out of range' => [['month' => 13], [2025, 2026], 12],
]);

test('only the active import is shown', function () {
    ($this->data)();
    $old = Import::factory()->create(['status' => 'superseded']);
    ($this->finance)($old, 'Revenue Company Total', 2024, 1, 1);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('filter.availableYears', [2025, 2026, 2027]));
});

test('lob performance lists every lob and a total', function () {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('lob-performance', ['years' => '2025,2026', 'month' => 1]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.rows.0.revenue.values.1', fn ($value) => abs($value - 44) < 0.001)
            ->where('report.rows.0.revenue.change', fn ($value) => abs($value - 0.1) < 0.001)
            ->where('report.rows.0.revenue.achievement', fn ($value) => abs($value - 0.88) < 0.001)
            ->where('report.rows.1.revenue.values', [null, null])
            ->where('report.rows.1.revenue.achievement', null)
            ->where('report.total.revenue.values.1', fn ($value) => abs($value - 44) < 0.001)));
});

test('trends can be limited to one lob', function () {
    ($this->data)();
    $lob = Lob::where('code', 'CCCM')->sole();

    $this->actingAs(User::factory()->create())
        ->get(route('trends', ['lob' => $lob->id, 'years' => '2026', 'month' => 2]))
        ->assertInertia(fn (Assert $page) => $page->where('lob', $lob->id)->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.revenue.0.values', fn ($values) => abs($values[1] - 44) < 0.001)
            ->where('report.cost.0.values', [null, null])));
});

test('a mapping change is visible without importing again', function () {
    $import = ($this->data)();
    MasterClosingTad::factory()->for($import)->create(['tahun' => 2026, 'periode' => 'DESEMBER', 'lob_new' => 'LOB-JGT']);
    $user = User::factory()->create();
    $tad = fn (?int $expected) => $this->actingAs($user)
        ->get(route('dashboard', ['years' => '2026']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload->where('report.lobs.1.tad', $expected)));

    $tad(null);

    $this->actingAs($user)
        ->post(route('lob-mappings.store'), ['source_value' => 'LOB-JGT', 'lob_id' => Lob::where('code', 'JAGOTI')->sole()->id])
        ->assertSessionHasNoErrors();

    $tad(1);
});

test('the default period ends at the last month that is filled in', function (?int $empty) {
    $import = ($this->data)();
    $import->finances()->where('tahun', 2026)->update(['november_actual' => $empty, 'desember_actual' => $empty]);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('filter.month', 10)->where('filter.missing', []));
})->with(['empty' => [null], 'zero' => [0]]);

test('selected months without figures are reported', function () {
    $import = ($this->data)();
    $import->finances()->where('tahun', 2026)->update(['april_actual' => null, 'desember_actual' => null]);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2025,2026', 'month' => 11]))
        ->assertInertia(fn (Assert $page) => $page->where('filter.missing', [['year' => 2026, 'months' => [4]]]));
});

test('a loss that shrinks counts as growth', function () {
    $import = ($this->data)();
    $margins = fn (int $year) => $import->finances()->where('list', 'Gross Margin Company Total')->where('tahun', $year);
    $margins(2025)->update(['januari_actual' => -100, 'januari_target' => -50]);
    $margins(2026)->update(['januari_actual' => -25, 'januari_target' => -50]);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2025,2026', 'month' => 1]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.kpis.1.change', fn ($value) => abs($value - 0.75) < 0.001)
            ->where('report.kpis.1.achievement', null)));
});

test('lists in the query string are ignored', function (string $route, string $parameter) {
    ($this->data)();

    $this->actingAs(User::factory()->create())->get(route($route)."?{$parameter}[]=x")->assertOk();
})->with([
    ['dashboard', 'years'], ['lob-performance', 'years'], ['trends', 'years'], ['details.index', 'tab'],
    ['details.export', 'tab'], ['imports.index', 'search'], ['users.index', 'sort'], ['lob-mappings.index', 'tab'],
]);

test('trends carry the monthly targets of the last selected year', function (string $route, string $prefix) {
    $import = ($this->data)();
    $import->finances()->where('list', 'Revenue Company Total')->where('tahun', 2026)->update(['februari_target' => 90]);

    $this->actingAs(User::factory()->create())
        ->get(route($route, ['years' => '2025,2026', 'month' => 2]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where("{$prefix}.targets.revenue", fn ($values) => abs($values[0] - 80) < 0.001 && abs($values[1] - 90) < 0.001 && count($values) === 2)
            ->where("{$prefix}.targets.cost", fn ($values) => abs($values[0] - 0.1) < 0.001 && abs($values[1] - 8 / 90) < 0.001)
            ->missing("{$prefix}.targets.tad")));
})->with([['dashboard', 'report.trend'], ['trends', 'report']]);

test('trends are summed up for the last selected year', function (array $years, ?float $growth, ?float $points) {
    ($this->data)();

    $this->actingAs(User::factory()->create())
        ->get(route('trends', ['years' => implode(',', $years), 'month' => 3]))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('report.summary.revenue.value', fn ($value) => abs($value - 330) < 0.001)
            ->where('report.summary.revenue.change', fn ($value) => $growth === null ? $value === null : abs($value - $growth) < 0.001)
            ->where('report.summary.cost.value', fn ($value) => abs($value - 0.2) < 0.001)
            ->where('report.summary.cost.change', fn ($value) => $points === null ? $value === null : abs($value - $points) < 0.001)
            ->where('report.summary.tad', ['value' => null, 'change' => null])));
})->with([
    'compared with the first year' => [[2025, 2026], 0.1, 0.1],
    'a single year has nothing to compare with' => [[2026], null, null],
]);

test('every lob is shown in the contribution, however many there are', function () {
    $import = ($this->data)();

    foreach (range(1, 9) as $number) {
        ($this->finance)($import, "Revenue Total LOB X{$number}", 2026, 1, 1);
        LobMapping::factory()->for(Lob::factory()->create(['sort_order' => 10 + $number]))->create([
            'sheet' => LobMappingSheet::Finance, 'metric' => LobMetric::Revenue, 'source_value' => "Revenue Total LOB X{$number}",
        ]);
    }

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['years' => '2026']))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->has('report.contribution.items', 11)
            ->where('report.contribution.items.10.isRest', true)));
});
