<?php

use App\Enums\ImportStatus;
use App\Models\Import;
use App\Models\MasterClosingTad;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests receive no notifications', function () {
    Import::factory()->active()->create();

    $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('notifications', []));
});

test('the outcome of an import is reported', function (ImportStatus $status, string $type, string $title) {
    Import::factory()->create(['status' => $status, 'original_name' => 'data.xlsx']);

    $this->actingAs(User::factory()->create())
        ->get(route('profile.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('notifications', 1)
            ->where('notifications.0.type', $type)
            ->where('notifications.0.title', $title)
            ->where('notifications.0.description', fn (string $text) => str_contains($text, 'data.xlsx')));
})->with([
    'pending' => [ImportStatus::Pending, 'info', 'Import sedang berjalan'],
    'processing' => [ImportStatus::Processing, 'info', 'Import sedang berjalan'],
    'active' => [ImportStatus::Active, 'success', 'Import selesai'],
    'superseded' => [ImportStatus::Superseded, 'success', 'Import selesai'],
    'failed' => [ImportStatus::Failed, 'error', 'Import gagal'],
]);

test('unmapped lobs come first', function () {
    MasterClosingTad::factory()->for(Import::factory()->active())->create(['lob_new' => 'LOB-JGT']);

    $this->actingAs(User::factory()->create())
        ->get(route('profile.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('notifications', 2)
            ->where('notifications.0.type', 'warning')
            ->where('notifications.0.title', '1 LOB belum dipetakan')
            ->where('notifications.0.url', route('lob-mappings.index')));
});

test('only the ten most recent imports are reported', function () {
    Import::factory()->count(11)->create(['status' => ImportStatus::Failed]);

    $this->actingAs(User::factory()->create())
        ->get(route('profile.edit'))
        ->assertInertia(fn (Assert $page) => $page->has('notifications', 10));
});
