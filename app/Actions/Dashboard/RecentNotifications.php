<?php

namespace App\Actions\Dashboard;

use App\Enums\ImportStatus;
use App\Models\Import;

/**
 * What users should know about: how recent imports ended and LOB names that
 * still need a mapping. Derived from existing data, so nothing extra is stored.
 */
class RecentNotifications
{
    private const int LIMIT = 10;

    public function __construct(private UnmappedLobs $unmappedLobs) {}

    /**
     * @return list<array{id: string, type: string, title: string, description: string, url: string, at: string|null}>
     */
    public function get(): array
    {
        $imports = Import::query()->with('user:id,name')->latest('id')->limit(self::LIMIT)->get();
        $notifications = array_values($imports->map($this->fromImport(...))->all());
        $unmapped = count($this->unmappedLobs->get());

        if ($unmapped > 0) {
            $active = $imports->firstWhere('status', ImportStatus::Active);

            array_unshift($notifications, [
                'id' => "unmapped-{$active?->id}-{$unmapped}",
                'type' => 'warning',
                'title' => "{$unmapped} LOB belum dipetakan",
                'description' => 'TAD-nya sudah dihitung di Corporate, tetapi belum masuk LOB mana pun.',
                'url' => route('lob-mappings.index'),
                'at' => $active?->finished_at?->toIso8601String(),
            ]);
        }

        return $notifications;
    }

    /**
     * @return array{id: string, type: string, title: string, description: string, url: string, at: string|null}
     */
    private function fromImport(Import $import): array
    {
        [$state, $type, $title] = match ($import->status) {
            ImportStatus::Pending, ImportStatus::Processing => ['running', 'info', 'Import sedang berjalan'],
            ImportStatus::Failed => ['failed', 'error', 'Import gagal'],
            ImportStatus::Active, ImportStatus::Superseded => ['done', 'success', 'Import selesai'],
        };

        return [
            'id' => "import-{$import->id}-{$state}",
            'type' => $type,
            'title' => $title,
            'description' => "{$import->original_name}, oleh {$import->user->name}.",
            'url' => route('imports.index'),
            'at' => ($import->finished_at ?? $import->created_at)?->toIso8601String(),
        ];
    }
}
