<?php

namespace App\Jobs;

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
            $importWorkbook->handle($this->import, Storage::disk('local')->path($this->import->file_path));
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
