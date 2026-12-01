<?php

namespace App\Jobs;

use App\Actions\Dashboard\DashboardData;
use App\Actions\Dashboard\UnmappedLobs;
use App\Actions\Imports\ImportWorkbook;
use App\Enums\ImportIssueLevel;
use App\Enums\ImportStatus;
use App\Models\Import;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Common\Exception\OpenSpoutException;
use Throwable;

class ProcessImport implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 1800;

    public bool $failOnTimeout = true;

    public function __construct(public Import $import) {}

    public function handle(ImportWorkbook $importWorkbook): void
    {
        if ($this->import->file_path === null) {
            return;
        }

        try {
            if ($importWorkbook->handle($this->import, Storage::disk('local')->path($this->import->file_path))) {
                rescue($this->warmCache(...));
            }
        } catch (OpenSpoutException $exception) {
            report($exception);
            $this->fail($exception);

            return;
        }

        $this->removeFile($this->import);
    }

    public function failed(?Throwable $exception): void
    {
        $import = $this->import->refresh();

        // Stopped after its data went live: the dashboard depends on it, so it stays.
        if ($import->status === ImportStatus::Active) {
            $this->removeFile($import);

            return;
        }

        app(ImportWorkbook::class)->discard($import);

        $import->issues()->create([
            'level' => ImportIssueLevel::Error,
            'sheet' => '-',
            'message' => $exception instanceof OpenSpoutException
                ? 'File tidak bisa dibaca sebagai Excel .xlsx.'
                : 'Import berhenti karena kesalahan sistem. Coba lagi atau hubungi pengelola dashboard.',
        ]);

        $import->update(['status' => ImportStatus::Failed, 'finished_at' => now()]);

        $this->removeFile($import);
    }

    /**
     * Fill the caches of the new data, so the first visitor does not wait for them.
     */
    private function warmCache(): void
    {
        app(DashboardData::class)->warm();
        app(UnmappedLobs::class)->get();
    }

    /**
     * The workbook contains employee names, so it is not kept after processing.
     */
    private function removeFile(Import $import): void
    {
        if ($import->file_path !== null) {
            Storage::disk('local')->delete($import->file_path);
            $import->update(['file_path' => null]);
        }
    }
}
