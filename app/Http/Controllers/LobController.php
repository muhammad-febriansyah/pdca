<?php

namespace App\Http\Controllers;

use App\Http\Requests\LobRequest;
use App\Models\Lob;
use Illuminate\Http\RedirectResponse;

class LobController extends Controller
{
    public function store(LobRequest $request): RedirectResponse
    {
        $lob = Lob::create($request->validated());

        $this->toast("LOB {$lob->name} ditambahkan.");

        return to_route('lob-mappings.index', ['tab' => 'lobs']);
    }

    public function update(LobRequest $request, Lob $lob): RedirectResponse
    {
        $lob->update($request->validated());

        $this->toast('Perubahan disimpan.');

        return to_route('lob-mappings.index', ['tab' => 'lobs']);
    }

    public function destroy(Lob $lob): RedirectResponse
    {
        if ($lob->mappings()->exists()) {
            $this->toast('LOB yang masih punya mapping tidak bisa dihapus.', 'error');
        } else {
            $lob->delete();
            $this->toast("LOB {$lob->name} dihapus.");
        }

        return to_route('lob-mappings.index', ['tab' => 'lobs']);
    }
}
