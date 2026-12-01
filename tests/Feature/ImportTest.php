<?php

use App\Enums\ImportStatus;
use App\Jobs\ProcessImport;
use App\Models\Import;
use App\Models\ImportIssue;
use App\Models\MasterFinance;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\Workbook;

beforeEach(function () {
    Storage::fake('local');
});

test('guests cannot upload a workbook', function () {
    $this->post(route('imports.store'))->assertRedirect(route('login'));
});

test('a workbook is stored privately and queued', function () {
    Queue::fake();
    $user = User::factory()->create();
    $path = (new Workbook)->save();

    $this->actingAs($user)
        ->post(route('imports.store'), ['file' => new UploadedFile($path, 'data.xlsx', test: true)])
        ->assertRedirect(route('imports.index'));

    $import = Import::sole();

    expect($import->user_id)->toBe($user->id)
        ->and($import->original_name)->toBe('data.xlsx')
        ->and($import->status)->toBe(ImportStatus::Pending);

    Storage::disk('local')->assertExists($import->file_path);
    Queue::assertPushed(ProcessImport::class, fn (ProcessImport $job) => $job->import->is($import));
});

test('an unsuitable file is refused', function (Closure $file) {
    Queue::fake();

    $this->actingAs(User::factory()->create())
        ->post(route('imports.store'), ['file' => $file()])
        ->assertSessionHasErrors('file');

    Queue::assertNothingPushed();
})->with([
    'missing' => fn () => null,
    'csv' => fn () => UploadedFile::fake()->createWithContent('data.csv', 'a;b'),
    'text renamed to xlsx' => function () {
        $path = tempnam(sys_get_temp_dir(), 'teks');
        file_put_contents($path, 'bukan excel');

        return new UploadedFile($path, 'data.xlsx', test: true);
    },
    'too large' => fn () => UploadedFile::fake()->create('data.xlsx', 51201, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
]);

test('only one import can run at a time', function (ImportStatus $status) {
    Queue::fake();
    Import::factory()->create(['status' => $status]);

    $this->actingAs(User::factory()->create())
        ->post(route('imports.store'), ['file' => new UploadedFile((new Workbook)->save(), 'data.xlsx', test: true)])
        ->assertSessionHasErrors(['file' => 'Masih ada import yang berjalan. Tunggu sampai selesai.']);

    Queue::assertNothingPushed();
})->with(['pending' => ImportStatus::Pending, 'processing' => ImportStatus::Processing]);

test('the workbook is deleted once it has been processed', function (bool $isValid, ImportStatus $status) {
    $workbook = new Workbook;

    if (! $isValid) {
        $workbook->tad(['SIMID' => null]);
    }

    Storage::disk('local')->put('imports/data.xlsx', file_get_contents($workbook->save()));
    $import = Import::factory()->create(['file_path' => 'imports/data.xlsx']);

    ProcessImport::dispatchSync($import);

    expect($import->refresh()->status)->toBe($status)
        ->and($import->file_path)->toBeNull();

    Storage::disk('local')->assertMissing('imports/data.xlsx');
})->with(['valid' => [true, ImportStatus::Active], 'invalid' => [false, ImportStatus::Failed]]);

test('figures are calculated ahead of the first visitor', function () {
    Storage::disk('local')->put('imports/data.xlsx', file_get_contents((new Workbook)->save()));
    $import = Import::factory()->create(['file_path' => 'imports/data.xlsx']);

    ProcessImport::dispatchSync($import);

    expect($import->refresh()->status)->toBe(ImportStatus::Active)
        ->and(Cache::has("dashboard.headcount.{$import->id}"))->toBeTrue()
        ->and(Cache::has("lob-mappings.names.{$import->id}"))->toBeTrue();
});

test('a job that stops unexpectedly cleans up after itself', function () {
    Storage::disk('local')->put('imports/data.xlsx', 'isi');
    $import = Import::factory()->create(['file_path' => 'imports/data.xlsx', 'status' => ImportStatus::Processing]);

    (new ProcessImport($import))->failed(new RuntimeException('rahasia internal'));

    expect($import->refresh()->status)->toBe(ImportStatus::Failed)
        ->and($import->issues->sole()->message)->not->toContain('rahasia internal');

    Storage::disk('local')->assertMissing('imports/data.xlsx');
});

test('a job that stops after its data went live keeps that data', function () {
    Storage::disk('local')->put('imports/data.xlsx', 'isi');
    $import = Import::factory()->active()->create(['file_path' => 'imports/data.xlsx']);
    MasterFinance::factory()->for($import)->create();

    (new ProcessImport($import))->failed(new RuntimeException('waktu habis'));

    expect($import->refresh()->status)->toBe(ImportStatus::Active)
        ->and($import->finances()->count())->toBe(1);

    Storage::disk('local')->assertMissing('imports/data.xlsx');
});

test('the history can be filtered', function (array $query, array $expected) {
    $this->travelTo('2026-12-01 10:00:00');
    $budi = User::factory()->create(['id' => 900]);
    Import::factory()->active()->for($budi)->create(['original_name' => 'desember.xlsx']);
    Import::factory()->create(['original_name' => 'november.xlsx', 'status' => ImportStatus::Failed, 'created_at' => '2026-11-30 23:59:59']);

    $this->actingAs($budi)
        ->get(route('imports.index', $query))
        ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('imports.data', fn ($rows) => $rows->pluck('name')->all() === $expected)));
})->with([
    'none' => [[], ['desember.xlsx', 'november.xlsx']],
    'search' => [['search' => 'nov'], ['november.xlsx']],
    'status' => [['status' => 'failed'], ['november.xlsx']],
    'unknown status' => [['status' => 'x'], ['desember.xlsx', 'november.xlsx']],
    'uploader' => [['user' => 900], ['desember.xlsx']],
    'last day is included' => [['from' => '2026-11-30', 'to' => '2026-11-30'], ['november.xlsx']],
    'invalid date is ignored' => [['from' => 'kemarin'], ['desember.xlsx', 'november.xlsx']],
    'sorted by name' => [['sort' => 'original_name', 'direction' => 'desc'], ['november.xlsx', 'desember.xlsx']],
    'unknown sort falls back' => [['sort' => 'file_hash', 'direction' => 'asc'], ['desember.xlsx', 'november.xlsx']],
]);

test('the report of an import is loaded on request', function () {
    $issue = ImportIssue::factory()->create(['message' => 'SIMID kosong.']);

    $this->actingAs(User::factory()->create())
        ->get(route('imports.index', ['report' => $issue->import_id]))
        ->assertInertia(fn (Assert $page) => $page
            ->missing('report')
            ->reloadOnly('report', fn (Assert $reload) => $reload->where('report.issues.0.message', 'SIMID kosong.')));
});

test('the number of queries does not grow with the history', function () {
    $countQueries = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();

        $this->get(route('imports.index'))->assertInertia(fn (Assert $page) => $page
            ->loadDeferredProps(fn (Assert $reload) => $reload->has('imports.data')));

        return count(DB::getQueryLog());
    };

    $this->actingAs(User::factory()->create());

    Import::factory()->count(2)->create();
    $few = $countQueries();

    Import::factory()->count(6)->create();

    expect($countQueries())->toBeLessThanOrEqual($few);
});
