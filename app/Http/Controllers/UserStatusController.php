<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class UserStatusController extends Controller
{
    public function store(User $user): RedirectResponse
    {
        $user->activate();

        $this->toast("{$user->name} diaktifkan.");

        return back();
    }

    /**
     * Users cannot deactivate themselves, which also keeps at least one account active.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->is($request->user())) {
            $this->toast('Kamu tidak bisa menonaktifkan akun sendiri.', 'error');

            return back();
        }

        $user->deactivate();

        $this->toast("{$user->name} dinonaktifkan.");

        return back();
    }
}
