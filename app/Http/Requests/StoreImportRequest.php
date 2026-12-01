<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreImportRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'extensions:xlsx', 'mimes:xlsx,zip', 'max:51200'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.required' => 'Pilih file Excel terlebih dahulu.',
            'file.extensions' => 'Gunakan file Excel berformat .xlsx.',
            'file.mimes' => 'Gunakan file Excel berformat .xlsx.',
            'file.max' => 'Ukuran file maksimal 50 MB.',
            'file.uploaded' => 'File gagal diunggah. Ukuran maksimal 50 MB.',
        ];
    }
}
