<?php

namespace App\Http\Middleware;

use App\Actions\Dashboard\RecentNotifications;
use App\Actions\Dashboard\UnmappedLobs;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $unmappedLobs = app(UnmappedLobs::class);

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'site' => fn () => SiteSetting::branding(),
            'auth' => [
                'user' => $request->user(),
            ],
            'unmappedLobCount' => fn () => $request->user() === null ? 0 : count($unmappedLobs->get()),
            'notifications' => fn () => $request->user() === null ? [] : (new RecentNotifications($unmappedLobs))->get(),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
