<?php

use App\Enums\LobMappingSheet;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

test('values without a mapping are listed and counted in the menu', function () {
    $import = Import::factory()->active()->create();
    LobMapping::factory()->create(['source_value' => 'LOB CCCM']);
    MasterClosingTad::factory()->for($import)->create();
    MasterClosingTad::factory()->for($import)->count(2)->create(['lob_new' => 'LOB-JGT', 'tahun' => 2026]);

    $this->get(route('lob-mappings.index'))->assertInertia(fn (Assert $page) => $page
        ->where('unmapped', [['name' => 'LOB-JGT', 'rows' => 2, 'years' => [2026]]])
        ->where('unmappedLobCount', 1));
});

test('only a value waiting in the active import can be mapped', function (Closure $arrange) {
    $arrange();

    $this->post(route('lob-mappings.store'), ['source_value' => 'LOB-JGT', 'lob_id' => Lob::factory()->create()->id])
        ->assertSessionHasErrors('source_value');
})->with([
    'unknown value' => [fn () => Import::factory()->active()->create()],
    'value of an old import' => [fn () => MasterClosingTad::factory()->create(['lob_new' => 'LOB-JGT'])],
    'already mapped' => [function () {
        MasterClosingTad::factory()->for(Import::factory()->active())->create(['lob_new' => 'LOB-JGT']);
        LobMapping::factory()->create(['source_value' => 'LOB-JGT', 'sheet' => LobMappingSheet::Tad]);
    }],
]);

test('a mapping can be moved to another lob but keeps its name', function () {
    $mapping = LobMapping::factory()->create(['source_value' => 'LOB-SL']);
    $lob = Lob::factory()->create();

    $this->put(route('lob-mappings.update', $mapping), ['lob_id' => $lob->id, 'source_value' => 'Lain'])->assertSessionHasNoErrors();

    expect($mapping->refresh()->lob_id)->toBe($lob->id)
        ->and($mapping->source_value)->toBe('LOB-SL');
});

test('a lob can be added with a normalized code', function () {
    $this->post(route('lobs.store'), ['code' => '  lob   baru ', 'name' => 'Baru', 'color' => 'chart-3', 'sort_order' => 8])->assertSessionHasNoErrors();

    $this->assertDatabaseHas('lobs', ['code' => 'LOB BARU', 'name' => 'Baru', 'color' => 'chart-3', 'sort_order' => 8]);
});

test('a lob can have a custom color', function () {
    $this->post(route('lobs.store'), ['code' => 'BARU', 'name' => 'Baru', 'color' => ' #0F766E ', 'sort_order' => 8])->assertSessionHasNoErrors();

    $this->assertDatabaseHas('lobs', ['code' => 'BARU', 'color' => '#0f766e']);
});

test('invalid lob data is refused', function (array $data, string $field) {
    Lob::factory()->create(['code' => 'CCCM']);

    $this->post(route('lobs.store'), [...['code' => 'BARU', 'name' => 'Baru', 'color' => 'chart-1', 'sort_order' => 8], ...$data])->assertSessionHasErrors($field);
})->with([
    'duplicate code' => [['code' => 'cccm'], 'code'],
    'missing code' => [['code' => ''], 'code'],
    'missing name' => [['name' => ''], 'name'],
    'unknown color' => [['color' => 'red'], 'color'],
    'color outside the palette' => [['color' => 'chart-9'], 'color'],
    'incomplete color code' => [['color' => '#0f7'], 'color'],
    'color code with more behind it' => [['color' => '#0f766e;x'], 'color'],
    'color too light for a white card' => [['color' => '#ffff00'], 'color'],
    'color given as a list' => [['color' => ['#0f766e']], 'color'],
    'order too low' => [['sort_order' => 0], 'sort_order'],
]);

test('the code of a lob never changes', function () {
    $lob = Lob::factory()->create(['code' => 'CCCM']);

    $this->put(route('lobs.update', $lob), ['code' => 'LAIN', 'name' => 'Nama Baru', 'color' => 'chart-2', 'sort_order' => 3])->assertSessionHasNoErrors();

    expect($lob->refresh())->code->toBe('CCCM')->name->toBe('Nama Baru');
});

test('a lob is only deleted when it has no mapping', function () {
    $used = LobMapping::factory()->create()->lob;
    $unused = Lob::factory()->create();

    $this->delete(route('lobs.destroy', $used));
    $this->delete(route('lobs.destroy', $unused));

    $this->assertModelExists($used);
    $this->assertModelMissing($unused);
});
