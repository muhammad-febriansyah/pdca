<?php

namespace App\Http\Requests;

use App\Models\Lob;
use App\Rules\LobColor;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LobRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // The code is what imports match on, so it can only be set once.
            'code' => $this->isMethod('post')
                ? ['required', 'string', 'max:50', Rule::unique(Lob::class)]
                : ['exclude'],
            'name' => ['required', 'string', 'max:255'],
            'color' => ['required', new LobColor],
            'sort_order' => ['required', 'integer', 'between:1,255'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['code' => 'kode', 'color' => 'warna', 'sort_order' => 'urutan'];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('color'))) {
            $this->merge(['color' => mb_strtolower(trim($this->input('color')))]);
        }

        if ($this->has('code')) {
            $this->merge(['code' => mb_strtoupper(trim($this->string('code')->squish()->value()))]);
        }
    }
}
