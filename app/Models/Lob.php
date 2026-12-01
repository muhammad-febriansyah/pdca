<?php

namespace App\Models;

use Database\Factories\LobFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $color
 * @property int $sort_order
 */
#[Fillable(['code', 'name', 'color', 'sort_order'])]
class Lob extends Model
{
    /** @use HasFactory<LobFactory> */
    use HasFactory;

    public $timestamps = false;

    /**
     * @return HasMany<LobMapping, $this>
     */
    public function mappings(): HasMany
    {
        return $this->hasMany(LobMapping::class);
    }
}
