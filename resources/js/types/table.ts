export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

export type TableFilters = {
    search: string;
    sort: string;
    direction: 'asc' | 'desc';
    perPage: number;
    [key: string]: string | number | undefined;
};
