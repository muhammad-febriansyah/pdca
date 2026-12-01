<?php

use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->actingAs(User::factory()->create());
    $this->valid = ['site_name' => 'Nama Baru', 'dashboard_title' => 'Judul'];
});

test('the identity of the website can be changed', function () {
    $this->put(route('site-settings.update'), [
        ...$this->valid,
        'footer_text' => '© 2026',
        'logo' => UploadedFile::fake()->image('logo.png'),
        'favicon' => UploadedFile::fake()->image('favicon.png'),
    ])->assertSessionHasNoErrors();

    $setting = SiteSetting::sole();

    expect($setting)->site_name->toBe('Nama Baru')->footer_text->toBe('© 2026');
    Storage::disk('public')->assertExists([$setting->logo_path, $setting->favicon_path]);
});

test('a replaced or removed logo is deleted', function (array $data) {
    Storage::disk('public')->put('branding/lama.png', 'isi');
    SiteSetting::factory()->create(['logo_path' => 'branding/lama.png']);

    $this->put(route('site-settings.update'), [...$this->valid, ...array_map(value(...), $data)])->assertSessionHasNoErrors();

    Storage::disk('public')->assertMissing('branding/lama.png');
})->with([
    'replaced' => [['logo' => fn () => UploadedFile::fake()->image('baru.png')]],
    'removed' => [['remove_logo' => '1']],
]);

test('invalid settings are refused', function (array $data, string $field) {
    $this->put(route('site-settings.update'), [...$this->valid, ...array_map(value(...), $data)])->assertSessionHasErrors($field);
})->with([
    'missing name' => [['site_name' => ''], 'site_name'],
    'missing title' => [['dashboard_title' => ''], 'dashboard_title'],
    'invalid email' => [['email' => 'bukan-email'], 'email'],
    'svg logo' => [['logo' => fn () => UploadedFile::fake()->createWithContent('a.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')], 'logo'],
    'logo too large' => [['logo' => fn () => UploadedFile::fake()->image('a.png')->size(2049)], 'logo'],
    'favicon too large' => [['favicon' => fn () => UploadedFile::fake()->image('a.png')->size(513)], 'favicon'],
]);

test('reset restores the defaults and deletes uploaded images', function () {
    Storage::disk('public')->put('branding/logo.png', 'isi');
    SiteSetting::factory()->create(['site_name' => 'Lain', 'logo_path' => 'branding/logo.png']);

    $this->delete(route('site-settings.reset'))->assertRedirect(route('site-settings.edit'));

    expect(SiteSetting::sole())->site_name->toBe('SIMGROUP Performance Dashboard')->logo_path->toBeNull();
    Storage::disk('public')->assertMissing('branding/logo.png');
});
