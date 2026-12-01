<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Passkeys\Passkey;
use Laravel\Passkeys\Passkeys;

beforeEach(function () {
    Storage::fake('public');
    $this->admin = User::factory()->create(['name' => 'Admin', 'email' => 'admin@example.test']);
    $this->actingAs($this->admin);
});

test('a user can be added with a photo and contact details', function () {
    $this->post(route('users.store'), [
        'name' => 'Budi Santoso',
        'email' => 'Budi@Example.test',
        'password' => 'Rahasia-2026!',
        'phone' => '0812 3456 7890',
        'address' => 'Jakarta',
        'avatar' => UploadedFile::fake()->image('foto.png'),
    ])->assertSessionHasNoErrors();

    $user = User::where('email', 'budi@example.test')->sole();

    expect($user)->name->toBe('Budi Santoso')->phone->toBe('0812 3456 7890')->address->toBe('Jakarta')
        ->and($user->isActive())->toBeTrue()
        ->and($user->email_verified_at)->not->toBeNull()
        ->and(Hash::check('Rahasia-2026!', $user->password))->toBeTrue();

    Storage::disk('public')->assertExists($user->avatar_path);
});

test('invalid user data is refused', function (array $data, string $field) {
    $this->post(route('users.store'), [
        ...['name' => 'Budi', 'email' => 'budi@example.test', 'password' => 'Rahasia-2026!'],
        ...array_map(value(...), $data),
    ])->assertSessionHasErrors($field);

    $this->assertDatabaseCount('users', 1);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'missing email' => [['email' => ''], 'email'],
    'email in use, other case' => [['email' => 'ADMIN@example.test'], 'email'],
    'missing password' => [['password' => ''], 'password'],
    'phone too long' => [['phone' => str_repeat('1', 21)], 'phone'],
    'phone with letters' => [['phone' => 'abc'], 'phone'],
    'address too long' => [['address' => str_repeat('a', 501)], 'address'],
    'avatar is svg' => [['avatar' => fn () => UploadedFile::fake()->createWithContent('a.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>')], 'avatar'],
    'avatar too large' => [['avatar' => fn () => UploadedFile::fake()->image('a.png')->size(2049)], 'avatar'],
]);

test('the password is kept when it is left empty', function () {
    $user = User::factory()->create();

    $this->put(route('users.update', $user), ['name' => 'Nama Baru', 'email' => $user->email, 'password' => ''])->assertSessionHasNoErrors();

    expect($user->refresh()->name)->toBe('Nama Baru')
        ->and(Hash::check('password', $user->password))->toBeTrue();
});

test('a replaced or removed photo is deleted', function (array $data) {
    Storage::disk('public')->put('avatars/lama.png', 'isi');
    $user = User::factory()->create(['avatar_path' => 'avatars/lama.png']);

    $this->put(route('users.update', $user), ['name' => $user->name, 'email' => $user->email, ...array_map(value(...), $data)])->assertSessionHasNoErrors();

    Storage::disk('public')->assertMissing('avatars/lama.png');
})->with([
    'replaced' => [['avatar' => fn () => UploadedFile::fake()->image('baru.png')]],
    'removed' => [['remove_avatar' => '1']],
]);

test('users can be filtered', function (array $query, array $expected) {
    $this->admin->forceFill(['created_at' => '2026-11-30 12:00:00', 'phone' => '0811'])->save();
    User::factory()->deactivated()->create(['name' => 'Budi', 'email' => 'budi@example.test', 'created_at' => '2026-12-01 23:30:00']);

    $this->get(route('users.index', $query))->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
        ->where('users.data', fn ($rows) => $rows->pluck('name')->all() === $expected)));
})->with([
    'none' => [[], ['Budi', 'Admin']],
    'name' => [['search' => 'bud'], ['Budi']],
    'email' => [['search' => 'admin@'], ['Admin']],
    'phone' => [['search' => '0811'], ['Admin']],
    'active' => [['status' => 'active'], ['Admin']],
    'inactive' => [['status' => 'inactive'], ['Budi']],
    'date range includes its last day' => [['from' => '2026-12-01', 'to' => '2026-12-01'], ['Budi']],
    'sorted by name' => [['sort' => 'name', 'direction' => 'asc'], ['Admin', 'Budi']],
]);

test('a deactivated user is signed out of every device', function () {
    $user = User::factory()->create();
    $token = $user->remember_token;
    DB::table('sessions')->insert(['id' => 'sesi-1', 'user_id' => $user->id, 'payload' => '', 'last_activity' => now()->timestamp]);

    $this->delete(route('users.deactivate', $user));

    expect($user->refresh()->isActive())->toBeFalse()
        ->and($user->remember_token)->not->toBe($token);

    $this->assertDatabaseMissing('sessions', ['id' => 'sesi-1']);
});

test('users cannot deactivate themselves', function () {
    $this->delete(route('users.deactivate', $this->admin));

    expect($this->admin->refresh()->isActive())->toBeTrue();
});

test('a deactivated user can be activated again', function () {
    $user = User::factory()->deactivated()->create();

    $this->post(route('users.activate', $user));
    $this->post(route('logout'));

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertRedirect(route('dashboard', absolute: false));
});

test('a deactivated user cannot sign in with the right password', function () {
    $user = User::factory()->deactivated()->create();
    $this->post(route('logout'));

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertSessionHasErrors(['email' => 'Akun kamu dinonaktifkan. Hubungi pengelola dashboard.']);

    $this->assertGuest();
});

test('a wrong password does not reveal that the account is deactivated', function () {
    $user = User::factory()->deactivated()->create();
    $this->post(route('logout'));

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'salah'])
        ->assertSessionHasErrors(['email' => 'Email atau password tidak cocok.']);
});

test('a deactivated user with two factor is refused before the challenge', function () {
    $user = User::factory()->withTwoFactor()->deactivated()->create();
    $this->post(route('logout'));

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');

    expect(session('login.id'))->toBeNull();
});

test('a passkey only signs in active users', function (bool $isActive) {
    $user = $isActive ? User::factory()->create() : User::factory()->deactivated()->create();
    $passkey = new Passkey;
    $passkey->setRelation('user', $user);

    expect(Passkeys::allowsLogin(request(), $passkey))->toBe($isActive);
})->with(['active' => true, 'deactivated' => false]);

test('a session that outlives the deactivation is ended on the next request', function () {
    $user = User::factory()->create();
    $this->actingAs($user);
    $user->forceFill(['deactivated_at' => now()])->save();

    $this->get(route('dashboard'))->assertRedirect(route('login'))->assertSessionHasErrors('email');

    $this->assertGuest();
});
