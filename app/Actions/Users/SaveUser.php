<?php

namespace App\Actions\Users;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;

class SaveUser
{
    /**
     * Save a user together with the photo, removing the photo it replaces.
     *
     * @param  array<string, mixed>  $data
     */
    public function handle(User $user, array $data): User
    {
        $avatar = $data['avatar'] ?? null;
        $previous = $user->avatar_path;

        $user->fill(Arr::only($data, ['name', 'email', 'phone', 'address']));

        if (filled($data['password'] ?? null)) {
            $user->password = $data['password'];
        }

        if ($avatar instanceof UploadedFile) {
            $user->avatar_path = $avatar->store('avatars', 'public') ?: $previous;
        } elseif ($data['remove_avatar'] ?? false) {
            $user->avatar_path = null;
        }

        $user->save();

        if ($previous !== null && $previous !== $user->avatar_path) {
            Storage::disk('public')->delete($previous);
        }

        return $user;
    }
}
