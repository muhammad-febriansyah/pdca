import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import type { TableFilters } from '@/types/table';

type Params = Record<string, string | number | undefined>;

/**
 * Keep the state of a server table in the query string, so it survives a
 * reload and can be shared as a link.
 */
export function useTableQuery(
    filters: TableFilters,
    only: string[],
    extra: Params = {},
) {
    const [isLoading, setIsLoading] = useState(false);
    const pending = useRef<Params | null>(null);
    const { perPage, ...rest } = filters;

    const visit = (changes: Params) => {
        // A change made before the previous one was answered builds on it.
        const query: Params = {
            ...(pending.current ?? { ...extra, ...rest, per_page: perPage }),
            page: 1,
            ...changes,
        };

        for (const key of Object.keys(query)) {
            if (query[key] === '' || query[key] === undefined) {
                delete query[key];
            }
        }

        pending.current = query;

        router.get(
            window.location.pathname,
            query as Record<string, string | number>,
            {
                only,
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setIsLoading(true),
                onFinish: () => {
                    if (pending.current === query) {
                        pending.current = null;
                        setIsLoading(false);
                    }
                },
            },
        );
    };

    return {
        set: visit,
        server: {
            sort: filters.sort,
            direction: filters.direction,
            isLoading,
            onSort: (sort: string, direction: 'asc' | 'desc') =>
                visit({ sort, direction }),
            onPage: (page: number) => visit({ page }),
            onPerPage: (size: number) => visit({ per_page: size }),
        },
    };
}
