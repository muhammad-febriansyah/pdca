<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * A color of the palette, or a custom one that can be seen on a white card.
 */
class LobColor implements ValidationRule
{
    private const int PALETTE_SIZE = 8;

    /** The lightest palette colors reach 2.6, so a custom one may be about as light. */
    private const float MIN_CONTRAST = 2.5;

    /**
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $color = is_string($value) ? $value : '';

        if (preg_match('/^chart-([1-9])$/D', $color, $match) === 1 && (int) $match[1] <= self::PALETTE_SIZE) {
            return;
        }

        if (preg_match('/^#[0-9a-f]{6}$/iD', $color) !== 1) {
            $fail('Pilih warna dari palet, atau tulis kode seperti #0F766E.');
        } elseif ($this->contrastOnWhite($color) < self::MIN_CONTRAST) {
            $fail('Warna terlalu terang untuk latar putih. Pilih yang lebih gelap.');
        }
    }

    private function contrastOnWhite(string $color): float
    {
        [$red, $green, $blue] = array_map(function (string $pair): float {
            $channel = hexdec($pair) / 255;

            return $channel <= 0.03928 ? $channel / 12.92 : (($channel + 0.055) / 1.055) ** 2.4;
        }, str_split(substr($color, 1), 2));

        return 1.05 / (0.2126 * $red + 0.7152 * $green + 0.0722 * $blue + 0.05);
    }
}
