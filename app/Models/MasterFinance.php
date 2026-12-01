<?php

namespace App\Models;

use App\Enums\Month;
use Database\Factories\MasterFinanceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $import_id
 * @property int $row_number
 * @property int $tahun
 * @property string $list
 * @property string|null $target_yearly
 * @property string|null $januari_target
 * @property string|null $januari_actual
 * @property string|null $januari_ach_mtd
 * @property string|null $februari_target
 * @property string|null $februari_actual
 * @property string|null $februari_ach_mtd
 * @property string|null $maret_target
 * @property string|null $maret_actual
 * @property string|null $maret_ach_mtd
 * @property string|null $april_target
 * @property string|null $april_actual
 * @property string|null $april_ach_mtd
 * @property string|null $mei_target
 * @property string|null $mei_actual
 * @property string|null $mei_ach_mtd
 * @property string|null $juni_target
 * @property string|null $juni_actual
 * @property string|null $juni_ach_mtd
 * @property string|null $juli_target
 * @property string|null $juli_actual
 * @property string|null $juli_ach_mtd
 * @property string|null $agustus_target
 * @property string|null $agustus_actual
 * @property string|null $agustus_ach_mtd
 * @property string|null $september_target
 * @property string|null $september_actual
 * @property string|null $september_ach_mtd
 * @property string|null $oktober_target
 * @property string|null $oktober_actual
 * @property string|null $oktober_ach_mtd
 * @property string|null $november_target
 * @property string|null $november_actual
 * @property string|null $november_ach_mtd
 * @property string|null $desember_target
 * @property string|null $desember_actual
 * @property string|null $desember_ach_mtd
 */
#[Fillable([
    'import_id',
    'row_number',
    'tahun',
    'list',
    'target_yearly',
    'januari_target',
    'januari_actual',
    'januari_ach_mtd',
    'februari_target',
    'februari_actual',
    'februari_ach_mtd',
    'maret_target',
    'maret_actual',
    'maret_ach_mtd',
    'april_target',
    'april_actual',
    'april_ach_mtd',
    'mei_target',
    'mei_actual',
    'mei_ach_mtd',
    'juni_target',
    'juni_actual',
    'juni_ach_mtd',
    'juli_target',
    'juli_actual',
    'juli_ach_mtd',
    'agustus_target',
    'agustus_actual',
    'agustus_ach_mtd',
    'september_target',
    'september_actual',
    'september_ach_mtd',
    'oktober_target',
    'oktober_actual',
    'oktober_ach_mtd',
    'november_target',
    'november_actual',
    'november_ach_mtd',
    'desember_target',
    'desember_actual',
    'desember_ach_mtd',
])]
class MasterFinance extends Model
{
    /** @use HasFactory<MasterFinanceFactory> */
    use HasFactory;

    public $timestamps = false;

    /**
     * Rows that hold at least one number; the others are only headings.
     *
     * @param  Builder<$this>  $query
     */
    #[Scope]
    protected function withFigures(Builder $query): void
    {
        $query->where(function (Builder $query): void {
            $query->whereNotNull('target_yearly');

            foreach (Month::cases() as $month) {
                $query->orWhereNotNull("{$month->value}_target")->orWhereNotNull("{$month->value}_actual");
            }
        });
    }

    /**
     * @return BelongsTo<Import, $this>
     */
    public function import(): BelongsTo
    {
        return $this->belongsTo(Import::class);
    }
}
