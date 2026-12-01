<?php

namespace App\Models;

use App\Enums\ImportIssueLevel;
use Database\Factories\ImportIssueFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $import_id
 * @property ImportIssueLevel $level
 * @property string $sheet
 * @property int|null $row_number
 * @property string|null $column_name
 * @property string $message
 */
#[Fillable(['import_id', 'level', 'sheet', 'row_number', 'column_name', 'message'])]
class ImportIssue extends Model
{
    /** @use HasFactory<ImportIssueFactory> */
    use HasFactory;

    public $timestamps = false;

    /**
     * @return BelongsTo<Import, $this>
     */
    public function import(): BelongsTo
    {
        return $this->belongsTo(Import::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'level' => ImportIssueLevel::class,
        ];
    }
}
