<?php

namespace App\Enums;

enum ImportIssueLevel: string
{
    case Error = 'error';
    case Warning = 'warning';
}
