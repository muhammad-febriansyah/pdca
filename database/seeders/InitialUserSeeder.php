<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class InitialUserSeeder extends Seeder
{
    /**
     * Seed the first account from the configuration without overwriting an existing one.
     */
    public function run(): void
    {
        $email = config('dashboard.initial_user.email');
        $password = config('dashboard.initial_user.password');

        if (blank($email) || blank($password)) {
            throw new RuntimeException('INITIAL_USER_EMAIL and INITIAL_USER_PASSWORD must be set before seeding.');
        }

        $user = User::firstOrNew(['email' => $email]);

        if ($user->exists) {
            return;
        }

        $user->forceFill([
            'name' => config('dashboard.initial_user.name'),
            'password' => $password,
            'email_verified_at' => now(),
        ])->save();
    }
}
