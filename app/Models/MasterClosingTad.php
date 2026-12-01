<?php

namespace App\Models;

use Database\Factories\MasterClosingTadFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $import_id
 * @property int $row_number
 * @property int $tahun
 * @property string $periode
 * @property string $simid
 * @property string $status_pegawai
 * @property string $employee_name
 * @property string $klien
 * @property string $cabang_klien
 * @property string $job
 * @property string|null $klien_assignment
 * @property string $company
 * @property string|null $area
 * @property string|null $region
 * @property string $group_klien
 * @property string $jenis_kontrak
 * @property string $penanganan
 * @property string|null $lob
 * @property string $status_kontrak
 * @property string $transaksi_tad
 * @property string $lob_new
 */
#[Fillable([
    'import_id',
    'row_number',
    'tahun',
    'periode',
    'simid',
    'status_pegawai',
    'employee_name',
    'klien',
    'cabang_klien',
    'job',
    'klien_assignment',
    'company',
    'area',
    'region',
    'group_klien',
    'jenis_kontrak',
    'penanganan',
    'lob',
    'status_kontrak',
    'transaksi_tad',
    'lob_new',
])]
#[Hidden(['employee_name'])]
class MasterClosingTad extends Model
{
    /** @use HasFactory<MasterClosingTadFactory> */
    use HasFactory;

    public $timestamps = false;

    /**
     * @return BelongsTo<Import, $this>
     */
    public function import(): BelongsTo
    {
        return $this->belongsTo(Import::class);
    }
}
