<?php

namespace App\Models;

use App\Enums\LobMappingSheet;
use App\Enums\LobMetric;
use Database\Factories\LobMappingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $lob_id
 * @property LobMappingSheet $sheet
 * @property LobMetric $metric
 * @property string $source_value
 */
#[Fillable(['lob_id', 'sheet', 'metric', 'source_value'])]
class LobMapping extends Model
{
    /** @use HasFactory<LobMappingFactory> */
    use HasFactory;

    public $timestamps = false;

    /**
     * @return BelongsTo<Lob, $this>
     */
    public function lob(): BelongsTo
    {
        return $this->belongsTo(Lob::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sheet' => LobMappingSheet::class,
            'metric' => LobMetric::class,
        ];
    }
}
