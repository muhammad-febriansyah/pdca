<?php

namespace App\Http\Controllers;

use App\Actions\Users\SaveUser;
use App\Http\Requests\UserRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->tableFilters($request, ['name', 'email', 'created_at'], 'created_at');
        $status = $request->string('status')->value();

        $users = fn () => User::query()
            ->when($filters['search'], fn (Builder $query, string $search) => $query->whereAny(['name', 'email', 'phone'], 'like', "%{$search}%"))
            ->when($status === 'active', fn (Builder $query) => $query->whereNull('deactivated_at'))
            ->when($status === 'inactive', fn (Builder $query) => $query->whereNotNull('deactivated_at'))
            ->tap(fn (Builder $query) => $this->whereDateRange($query, $request))
            ->orderBy($filters['sort'], $filters['direction'])
            ->orderBy('id')
            ->paginate($filters['perPage'])
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'address' => $user->address,
                'avatar' => $user->avatar,
                'isActive' => $user->isActive(),
                'createdAt' => $user->created_at?->toIso8601String(),
            ]);

        return Inertia::render('users/index', [
            'users' => Inertia::defer($users),
            'filters' => [...$filters, ...$request->only(['status', 'from', 'to'])],
        ]);
    }

    public function store(UserRequest $request, SaveUser $saveUser): RedirectResponse
    {
        $user = new User;
        $user->forceFill(['email_verified_at' => now()]);
        $saveUser->handle($user, $request->validated());

        $this->toast('User ditambahkan.');

        return back();
    }

    public function update(UserRequest $request, User $user, SaveUser $saveUser): RedirectResponse
    {
        $saveUser->handle($user, $request->validated());

        $this->toast('Perubahan disimpan.');

        return back();
    }
}
