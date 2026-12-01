import { router } from '@inertiajs/react';
import { useState } from 'react';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MONTHS } from '@/lib/format';
import type { Filter } from '@/types/dashboard';

export function DashboardFilters({
    filter,
    params = {},
}: {
    filter: Filter;
    /** Other query parameters of the page that must survive a filter change. */
    params?: Record<string, string | number | undefined>;
}) {
    // Shown at once, and the base for a change made before the answer arrives.
    const [chosen, setChosen] = useState(filter);
    const [lastFilter, setLastFilter] = useState(filter);

    if (filter !== lastFilter) {
        setLastFilter(filter);
        setChosen(filter);
    }

    const apply = (years: number[], month: number) => {
        setChosen({ ...chosen, years, month });
        router.get(
            window.location.pathname,
            { ...params, years: years.join(','), month },
            {
                only: ['filter', 'report', 'lob'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onError: () => setChosen(filter),
                onNetworkError: () => setChosen(filter),
            },
        );
    };

    if (filter.availableYears.length === 0) {
        return null;
    }

    return (
        <>
            <Select
                value={String(chosen.month)}
                onValueChange={(value) => apply(chosen.years, Number(value))}
            >
                <SelectTrigger aria-label="Periode" className="w-44">
                    <SelectValue placeholder="Pilih periode" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {MONTHS.map((month, index) => (
                            <SelectItem key={month} value={String(index + 1)}>
                                s.d. {month}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
            <ToggleGroup
                type="multiple"
                aria-label="Tahun"
                value={chosen.years.map(String)}
                onValueChange={(values: string[]) => {
                    if (values.length > 0) {
                        apply(
                            values.map(Number).sort((a, b) => a - b),
                            chosen.month,
                        );
                    }
                }}
            >
                {filter.availableYears.map((year) => (
                    <ToggleGroupItem key={year} value={String(year)}>
                        {year}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </>
    );
}

/** Keep the dashboard filter while moving between dashboard pages. */
export function filterQuery(url: string): Record<string, string> {
    const params = new URLSearchParams(url.split('?')[1] ?? '');
    const query: Record<string, string> = {};

    for (const key of ['years', 'month']) {
        const value = params.get(key);

        if (value) {
            query[key] = value;
        }
    }

    return query;
}
