<?php

namespace App\Actions\Imports;

use App\Enums\ImportIssueLevel;
use App\Models\Import;

class IssueLog
{
    private const int LIMIT = 200;

    private const int MESSAGE_LIMIT = 255;

    /** @var list<array{level: string, sheet: string, row_number: int|null, column_name: string|null, message: string}> */
    private array $issues = [];

    private bool $hasErrors = false;

    public function error(string $sheet, string $message, ?int $row = null, ?string $column = null): void
    {
        $this->hasErrors = true;
        $this->add(ImportIssueLevel::Error, $sheet, $message, $row, $column);
    }

    public function warning(string $sheet, string $message, ?int $row = null, ?string $column = null): void
    {
        $this->add(ImportIssueLevel::Warning, $sheet, $message, $row, $column);
    }

    public function hasErrors(): bool
    {
        return $this->hasErrors;
    }

    public function isFull(): bool
    {
        return count($this->issues) >= self::LIMIT;
    }

    public function save(Import $import): void
    {
        $import->issues()->createMany($this->issues);
    }

    private function add(ImportIssueLevel $level, string $sheet, string $message, ?int $row, ?string $column): void
    {
        if ($this->isFull()) {
            return;
        }

        $this->issues[] = [
            'level' => $level->value,
            'sheet' => $sheet,
            'row_number' => $row,
            'column_name' => $column,
            'message' => mb_substr($message, 0, self::MESSAGE_LIMIT),
        ];
    }
}
