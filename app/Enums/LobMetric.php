<?php

namespace App\Enums;

enum LobMetric: string
{
    case Revenue = 'revenue';
    case GrossMargin = 'gross_margin';
    case Opex = 'opex';
    case GrossProfit = 'gross_profit';
    case Tad = 'tad';
}
