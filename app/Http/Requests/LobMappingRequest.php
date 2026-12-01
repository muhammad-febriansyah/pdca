<?php

namespace App\Http\Requests;

use App\Enums\LobMappingSheet;
use App\Models\Import;
use App\Models\Lob;
use App\Models\LobMapping;
use App\Models\MasterClosingTad;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LobMappingRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'lob_id' => ['required', Rule::exists(Lob::class, 'id')],
            // Only values waiting in the active import can be mapped by hand.
            'source_value' => $this->isMethod('post') ? [
                'required',
                'string',
                Rule::exists(MasterClosingTad::class, 'lob_new')->whereIn('import_id', Import::active()->pluck('id')->all()),
                Rule::unique(LobMapping::class)->where('sheet', LobMappingSheet::Tad->value),
            ] : ['exclude'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['lob_id' => 'LOB', 'source_value' => 'nama di Excel'];
    }
}
