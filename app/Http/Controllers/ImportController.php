<?php

namespace App\Http\Controllers;

use App\Enums\ImportStatus;
use App\Http\Requests\StoreImportRequest;
use App\Jobs\ProcessImport;
use App\Models\Import;
use App\Models\ImportIssue;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ImportController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->tableFilters($request, ['created_at', 'original_name'], 'created_at');

        $imports = fn () => Import::query()
            ->with('user:id,name')
            ->withCount('issues')
            ->when($filters['search'], fn (Builder $query, string $search) => $query->whereLike('original_name', "%{$search}%"))
            ->when(ImportStatus::tryFrom($request->string('status')->value()), fn (Builder $query, ImportStatus $status) => $query->where('status', $status))
            ->when($request->integer('user'), fn (Builder $query, int $user) => $query->where('user_id', $user))
            ->tap(fn (Builder $query) => $this->whereDateRange($query, $request))
            ->orderBy($filters['sort'], $filters['direction'])
            ->orderByDesc('id')
            ->paginate($filters['perPage'])
            ->withQueryString()
            ->through(fn (Import $import) => $this->importProps($import));

        return Inertia::render('imports/index', [
            'imports' => Inertia::defer($imports),
            'filters' => [...$filters, ...$request->only(['status', 'user', 'from', 'to'])],
            'uploaders' => User::query()->whereHas('imports')->orderBy('name')->get(['id', 'name']),
            'running' => $this->running(),
            'report' => Inertia::optional(fn () => $this->report($request->integer('report'))),
        ]);
    }

    /**
     * @throws ValidationException
     */
    public function store(StoreImportRequest $request): RedirectResponse
    {
        $file = $request->file('file');

        $import = Cache::lock('imports.start', 30)->get(function () use ($request, $file): ?Import {
            if ($this->running() !== null) {
                return null;
            }

            return $request->user()->imports()->create([
                'original_name' => $file->getClientOriginalName(),
                'file_path' => $file->store('imports', 'local'),
                'file_hash' => hash_file('sha256', $file->getRealPath()),
                'status' => ImportStatus::Pending,
            ]);
        });

        if (! $import instanceof Import) {
            throw ValidationException::withMessages(['file' => 'Masih ada import yang berjalan. Tunggu sampai selesai.']);
        }

        ProcessImport::dispatch($import);

        $this->toast('Import dimulai.');

        return to_route('imports.index');
    }

    /**
     * @return array<string, mixed>|null
     */
    private function running(): ?array
    {
        $import = Import::query()
            ->whereIn('status', [ImportStatus::Pending, ImportStatus::Processing])
            ->with('user:id,name')
            ->latest('id')
            ->first();

        return $import === null ? null : $this->importProps($import);
    }

    /**
     * @return array<string, mixed>
     */
    private function importProps(Import $import): array
    {
        return [
            'id' => $import->id,
            'name' => $import->original_name,
            'uploader' => $import->user->name,
            'status' => $import->status->value,
            'progress' => $import->progress,
            'rowCount' => $import->finance_row_count + $import->tad_row_count,
            'issueCount' => (int) $import->getAttribute('issues_count'),
            'createdAt' => $import->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array{id: int, name: string, issues: list<array<string, mixed>>}|null
     */
    private function report(int $id): ?array
    {
        $import = Import::with('issues')->find($id);

        return $import === null ? null : [
            'id' => $import->id,
            'name' => $import->original_name,
            'issues' => array_values($import->issues->map(fn (ImportIssue $issue) => [
                'id' => $issue->id,
                'level' => $issue->level->value,
                'sheet' => $issue->sheet,
                'row' => $issue->row_number,
                'column' => $issue->column_name,
                'message' => $issue->message,
            ])->all()),
        ];
    }
}
