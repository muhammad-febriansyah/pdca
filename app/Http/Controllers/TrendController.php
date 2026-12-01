<?php

namespace App\Http\Controllers;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\DashboardFilter;
use App\Models\Lob;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrendController extends Controller
{
    public function __invoke(Request $request, DashboardData $data): Response
    {
        $filter = DashboardFilter::fromRequest($request, $data);
        $lob = $data->lobs()->firstWhere('id', $request->integer('lob'));

        return Inertia::render('trends', [
            'filter' => $this->filterProps($filter, $data),
            'lobs' => $data->lobs()->map(fn (Lob $item) => ['id' => $item->id, 'name' => $item->name])->values()->all(),
            'lob' => $lob?->id,
            'hasData' => ! $data->isEmpty(),
            'report' => Inertia::defer(fn () => $data->isEmpty() ? null : $data->trend($filter, $lob)),
        ]);
    }
}
