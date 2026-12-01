<?php

namespace App\Models;

use Database\Factories\SiteSettingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property string $site_name
 * @property string $dashboard_title
 * @property string|null $logo_path
 * @property string|null $favicon_path
 * @property string|null $company_name
 * @property string|null $email
 * @property string|null $phone
 * @property string|null $address
 * @property string|null $footer_text
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'site_name',
    'dashboard_title',
    'logo_path',
    'favicon_path',
    'company_name',
    'email',
    'phone',
    'address',
    'footer_text',
])]
class SiteSetting extends Model
{
    /** @use HasFactory<SiteSettingFactory> */
    use HasFactory;

    public const array DEFAULTS = [
        'site_name' => 'SIMGROUP Performance Dashboard',
        'dashboard_title' => 'Performance Dashboard',
        'logo_path' => null,
        'favicon_path' => null,
        'company_name' => 'SIMGROUP',
        'email' => null,
        'phone' => null,
        'address' => null,
        'footer_text' => null,
    ];

    private const string DEFAULT_LOGO = 'images/logo.png';

    private const string DEFAULT_FAVICON = 'images/favicon.png';

    /**
     * The single settings row, prepared with the defaults when it does not exist yet.
     */
    public static function current(): self
    {
        return self::query()->first() ?? new self(self::DEFAULTS);
    }

    /**
     * The identity shown on every page, with defaults while nothing has been uploaded.
     *
     * @return array{name: string, title: string, logo: string, favicon: string, footer: string|null}
     */
    public static function branding(): array
    {
        $setting = once(fn () => self::query()->first());

        return [
            'name' => $setting->site_name ?? config('app.name'),
            'title' => $setting->dashboard_title ?? config('app.name'),
            'logo' => self::assetUrl($setting?->logo_path, self::DEFAULT_LOGO),
            'favicon' => self::assetUrl($setting?->favicon_path, self::DEFAULT_FAVICON),
            'footer' => $setting?->footer_text,
        ];
    }

    private static function assetUrl(?string $path, string $default): string
    {
        return $path === null ? asset($default) : Storage::disk('public')->url($path);
    }
}
