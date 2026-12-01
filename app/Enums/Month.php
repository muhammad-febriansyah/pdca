<?php

namespace App\Enums;

enum Month: string
{
    case Januari = 'januari';
    case Februari = 'februari';
    case Maret = 'maret';
    case April = 'april';
    case Mei = 'mei';
    case Juni = 'juni';
    case Juli = 'juli';
    case Agustus = 'agustus';
    case September = 'september';
    case Oktober = 'oktober';
    case November = 'november';
    case Desember = 'desember';

    public static function fromNumber(int $number): self
    {
        return self::cases()[$number - 1];
    }

    /**
     * The value used in the PERIODE column of MASTER CLOSING TAD.
     */
    public static function tryFromPeriode(string $periode): ?self
    {
        return self::tryFrom(mb_strtolower($periode));
    }

    public function number(): int
    {
        return (int) array_search($this, self::cases(), true) + 1;
    }

    public function label(): string
    {
        return ucfirst($this->value);
    }

    public function periode(): string
    {
        return mb_strtoupper($this->value);
    }

    /**
     * The months from January up to and including this one.
     *
     * @return list<self>
     */
    public function yearToDate(): array
    {
        return array_slice(self::cases(), 0, $this->number());
    }
}
