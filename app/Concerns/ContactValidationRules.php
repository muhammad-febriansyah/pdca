<?php

namespace App\Concerns;

use Illuminate\Contracts\Validation\ValidationRule;

trait ContactValidationRules
{
    /**
     * Get the validation rules for the contact details and photo of a user.
     *
     * @return array<string, array<int, ValidationRule|string>>
     */
    protected function contactRules(): array
    {
        return [
            'phone' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+()\-\s]+$/'],
            'address' => ['nullable', 'string', 'max:500'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_avatar' => ['boolean'],
        ];
    }
}
