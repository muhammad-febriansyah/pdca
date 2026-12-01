<?php

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    config([
        'dashboard.initial_user' => [
            'name' => 'Administrator',
            'email' => 'admin@example.test',
            'password' => 'Initial-Pass-2026!',
        ],
    ]);
});

test('seeding creates one active account that can log in', function () {
    $this->seed();

    $user = User::sole();

    expect($user->email)->toBe('admin@example.test')
        ->and($user->isActive())->toBeTrue()
        ->and($user->email_verified_at)->not->toBeNull();

    $this->post(route('login.store'), [
        'email' => 'admin@example.test',
        'password' => 'Initial-Pass-2026!',
    ])->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticatedAs($user);
});

test('seeding again keeps the existing account untouched', function () {
    $this->seed();
    User::sole()->update(['name' => 'Budi Santoso', 'password' => 'Changed-Pass-2026!']);

    $this->seed();

    $user = User::sole();

    expect($user->name)->toBe('Budi Santoso')
        ->and(Hash::check('Changed-Pass-2026!', $user->password))->toBeTrue();
});

test('seeding fails without initial credentials', function (string $key) {
    config(["dashboard.initial_user.{$key}" => null]);

    expect(fn () => $this->seed())->toThrow(RuntimeException::class);

    $this->assertDatabaseEmpty('users');
})->with(['email' => 'email', 'password' => 'password']);

test('seeding creates the seven lobs in order', function () {
    $this->seed();

    expect(Lob::orderBy('sort_order')->pluck('name')->all())
        ->toBe(['CCCM', 'MSM LO', 'MSM BPO', 'Sales', 'SM', 'JAGOTI', 'Security']);
});

test('tad values are mapped to their lob', function (string $lobNew, string $code) {
    $this->seed();

    $mapping = LobMapping::where('sheet', LobMappingSheet::Tad)->where('source_value', $lobNew)->sole();

    expect($mapping->lob->code)->toBe($code);
})->with([
    'LOB CCCM' => ['LOB CCCM', 'CCCM'],
    'LOB MSM FIF' => ['LOB MSM FIF', 'MSM LO'],
    'MSM Labour' => ['MSM Labour', 'MSM LO'],
    'MSM BPO & GOV' => ['MSM BPO & GOV', 'MSM BPO'],
    'LOB-SL' => ['LOB-SL', 'SALES'],
    'LOB SM' => ['LOB SM', 'SM'],
]);

test('finance labels are mapped to their lob', function (LobMetric $metric, string $label) {
    $this->seed();

    $mapping = LobMapping::where('sheet', LobMappingSheet::Finance)->where('source_value', $label)->sole();

    expect($mapping->metric)->toBe($metric)
        ->and($mapping->lob->code)->toBe('SALES');
})->with([
    'revenue' => [LobMetric::Revenue, 'Revenue Total LOB SALES'],
    'gross margin' => [LobMetric::GrossMargin, 'Gross Margin Total LOB SALES'],
    'opex' => [LobMetric::Opex, 'Opex Total LOB SALES'],
    'gross profit' => [LobMetric::GrossProfit, 'Gross Profit Total LOB SALES'],
]);

test('the msm parent label is never mapped', function () {
    $this->seed();

    $this->assertDatabaseMissing('lob_mappings', ['source_value' => 'Revenue Total LOB MSM']);
});

test('seeding again keeps lob and setting changes made by users', function () {
    $this->seed();
    Lob::where('code', 'SALES')->update(['name' => 'Sales Nasional']);
    SiteSetting::sole()->update(['site_name' => 'Nama Baru']);
    $mappingCount = LobMapping::count();

    $this->seed();

    expect(Lob::where('code', 'SALES')->sole()->name)->toBe('Sales Nasional')
        ->and(SiteSetting::sole()->site_name)->toBe('Nama Baru')
        ->and(LobMapping::count())->toBe($mappingCount);
});
