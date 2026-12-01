<?php

namespace App\Http\Controllers;

use App\Http\Requests\SiteSettingRequest;
use App\Models\SiteSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SiteSettingController extends Controller
{
    public function edit(): Response
    {
        $setting = SiteSetting::current();

        return Inertia::render('site-settings', [
            'setting' => [
                ...$setting->only(['site_name', 'dashboard_title', 'company_name', 'email', 'phone', 'address', 'footer_text']),
                'has_logo' => $setting->logo_path !== null,
                'has_favicon' => $setting->favicon_path !== null,
            ],
        ]);
    }

    public function update(SiteSettingRequest $request): RedirectResponse
    {
        $setting = SiteSetting::current();
        $previous = [$setting->logo_path, $setting->favicon_path];

        $setting->fill(Arr::except($request->validated(), ['logo', 'favicon', 'remove_logo', 'remove_favicon']));

        foreach (['logo', 'favicon'] as $image) {
            $file = $request->file($image);

            if ($file instanceof UploadedFile) {
                $setting->setAttribute("{$image}_path", $file->store('branding', 'public') ?: null);
            } elseif ($request->boolean("remove_{$image}")) {
                $setting->setAttribute("{$image}_path", null);
            }
        }

        $setting->save();
        $this->deleteUnused($previous, $setting);

        $this->toast('Perubahan disimpan.');

        return to_route('site-settings.edit');
    }

    public function destroy(): RedirectResponse
    {
        $setting = SiteSetting::current();
        $previous = [$setting->logo_path, $setting->favicon_path];

        $setting->fill(SiteSetting::DEFAULTS)->save();
        $this->deleteUnused($previous, $setting);

        $this->toast('Pengaturan dikembalikan ke default.');

        return to_route('site-settings.edit');
    }

    /**
     * @param  list<string|null>  $previous
     */
    private function deleteUnused(array $previous, SiteSetting $setting): void
    {
        $unused = array_diff(array_filter($previous), [$setting->logo_path, $setting->favicon_path]);

        Storage::disk('public')->delete(array_values($unused));
    }
}
