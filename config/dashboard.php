<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Password Reset Link
    |--------------------------------------------------------------------------
    |
    | Hides the password reset link on the login page while outgoing email has
    | not been set up. The reset pages themselves stay available by URL.
    |
    */

    'show_password_reset' => (bool) env('SHOW_PASSWORD_RESET', false),

    /*
    |--------------------------------------------------------------------------
    | Initial User
    |--------------------------------------------------------------------------
    |
    | There is no public registration. These credentials create the very first
    | account when the database is seeded. Existing accounts are never changed.
    |
    */

    'initial_user' => [
        'name' => env('INITIAL_USER_NAME', 'Administrator'),
        'email' => env('INITIAL_USER_EMAIL'),
        'password' => env('INITIAL_USER_PASSWORD'),
    ],

];
