<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\UnmappedLobs;
use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use App\Http\Requests\LobMappingRequest;
use App\Models\Lob;
use App\Models\LobMapping;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LobMappingController extends Controller
{
    public function index(Request $request, UnmappedLobs $unmapped): Response
    {
        return Inertia::render('lob-mappings/index', [
            'tab' => $request->string('tab')->value() === 'lobs' ? 'lobs' : 'mappings',
            'unmapped' => $unmapped->get(),
            'lobs' => Lob::query()->withCount('mappings')->orderBy('sort_order')->orderBy('id')->get(),
            'mappings' => LobMapping::query()
                ->with('lob:id,name,color')
                ->orderBy('sheet')
                ->orderBy('source_value')
                ->get(),
        ]);
    }

    public function store(LobMappingRequest $request): RedirectResponse
    {
        $mapping = LobMapping::create([
            ...$request->validated(),
            'sheet' => LobMappingSheet::Tad,
            'metric' => LobMetric::Tad,
        ]);

        $this->toast("{$mapping->source_value} dipetakan ke {$mapping->lob->name}.");

        return to_route('lob-mappings.index');
    }

    public function update(LobMappingRequest $request, LobMapping $lobMapping): RedirectResponse
    {
        $lobMapping->update($request->validated());

        $this->toast("{$lobMapping->source_value} dipetakan ke {$lobMapping->lob()->value('name')}.");

        return to_route('lob-mappings.index');
    }
}
