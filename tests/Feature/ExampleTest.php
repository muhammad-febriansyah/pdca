<?php

use App\Models\User;

test('guests visiting home are redirected to the login page', function () {
    $response = $this->get(route('home'));

    $response->assertRedirect(route('login'));
});

test('authenticated users visiting home end up on the dashboard', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)
        ->followingRedirects()
        ->get(route('home'));

    $response->assertOk();
    expect(url()->current())->toBe(route('dashboard'));
});
