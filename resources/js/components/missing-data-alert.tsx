import { TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MONTHS } from '@/lib/format';
import type { Filter } from '@/types/dashboard';

/** Totals over months that are not filled in yet cannot be compared fairly. */
export function MissingDataAlert({ filter }: { filter: Filter }) {
    if (filter.missing.length === 0) {
        return null;
    }

    const list = filter.missing
        .map(
            ({ year, months }) =>
                `${year} (${months.map((month) => MONTHS[month - 1]).join(', ')})`,
        )
        .join('; ');

    return (
        <Alert className="bg-warning-soft text-warning">
            <TriangleAlert />
            <AlertDescription className="text-warning">
                Data belum lengkap: {list}. Total, pencapaian, dan perubahan
                belum bisa dibandingkan penuh.
            </AlertDescription>
        </Alert>
    );
}
