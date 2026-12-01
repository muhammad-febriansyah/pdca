<?php

use App\Models\SiteSetting;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('default branding is used while nothing has been uploaded', function () {
    $this->get(route('login'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.name', config('app.name'))
            ->where('site.logo', asset('images/logo.png'))
            ->where('site.favicon', asset('images/favicon.png')));
});

test('branding from the site settings is shared with every page', function () {
    SiteSetting::factory()->create([
        'site_name' => 'Nama Baru',
        'logo_path' => 'branding/logo.png',
        'favicon_path' => 'branding/favicon.png',
    ]);

    $this->get(route('login'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.name', 'Nama Baru')
            ->where('site.logo', Storage::disk('public')->url('branding/logo.png'))
            ->where('site.favicon', Storage::disk('public')->url('branding/favicon.png')));
});

test('the appearance page no longer exists', function () {
    $this->get('/settings/appearance')->assertNotFound();
});
