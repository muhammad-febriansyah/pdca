export type Filter = {
    years: number[];
    month: number;
    availableYears: number[];
    /** Selected months that have no figures yet. */
    missing: { year: number; months: number[] }[];
};

export type YearSeries = { year: number; values: (number | null)[] };

export type Kpi = {
    key: 'revenue' | 'grossMargin' | 'tad' | 'cost';
    name: string;
    value: number | null;
    target: number | null;
    achievement: number | null;
    change: number | null;
    history: { year: number; value: number | null }[];
    lowerIsBetter: boolean;
};

export type Trend = Record<
    'revenue' | 'grossMargin' | 'tad' | 'cost',
    YearSeries[]
> & {
    /** Monthly targets of the last selected year; TAD has none. */
    targets: Record<'revenue' | 'grossMargin' | 'cost', (number | null)[]>;
    /** The last selected year compared with the first. */
    summary: Record<
        'revenue' | 'grossMargin' | 'tad' | 'cost',
        { value: number | null; change: number | null }
    >;
};
