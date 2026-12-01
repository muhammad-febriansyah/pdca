import type { ApexOptions } from 'apexcharts';
import { Chart } from '@/components/chart';
import { cssColor, yearColor } from '@/lib/chart-colors';
import { formatNumber, SHORT_MONTHS } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Filter, Trend, YearSeries } from '@/types/dashboard';

export type TrendMetric = 'revenue' | 'grossMargin' | 'tad' | 'cost';

type Values = (number | null)[];

const toUnit = (values: Values, divide: number): Values =>
    values.map((value) => (value === null ? null : value / divide));

/** Money as columns, headcount as columns per year and cost as a line. */
export function TrendChart({
    trend,
    metric,
    filter,
    label,
    height = 280,
}: {
    trend: Trend;
    metric: TrendMetric;
    filter: Filter;
    label: string;
    height?: number;
}) {
    const series = trend[metric];

    switch (metric) {
        case 'tad':
            return (
                <YearPanels
                    series={series}
                    filter={filter}
                    label={label}
                    height={height}
                />
            );
        case 'cost':
            return (
                <CostLines
                    series={series}
                    target={trend.targets.cost}
                    filter={filter}
                    label={label}
                    height={height}
                />
            );
        default:
            return (
                <MoneyColumns
                    series={series}
                    target={trend.targets[metric]}
                    filter={filter}
                    label={label}
                    height={height}
                />
            );
    }
}

type ChartProps = {
    series: YearSeries[];
    filter: Filter;
    label: string;
    height: number;
};

const hasTarget = (target: Values) => target.some((value) => value !== null);

function Legend({
    series,
    filter,
    target,
}: {
    series: YearSeries[];
    filter: Filter;
    target?: 'solid' | 'dashed';
}) {
    return (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {series.map((item) => (
                <li key={item.year} className="flex items-center gap-1.5">
                    <span
                        className="size-2.5 rounded-[3px]"
                        style={{
                            background: `var(--${yearColor(item.year, filter)})`,
                        }}
                    />
                    {item.year}
                </li>
            ))}
            {target && (
                <li className="flex items-center gap-1.5">
                    <span
                        className={cn(
                            'w-4 border-t-2 border-foreground',
                            target === 'dashed' && 'border-dashed',
                        )}
                    />
                    Target {series[series.length - 1]?.year}
                </li>
            )}
        </ul>
    );
}

function monthName(_: number, options?: { dataPointIndex?: number }): string {
    return SHORT_MONTHS[options?.dataPointIndex ?? -1] ?? '';
}

function commonOptions(series: YearSeries[]): ApexOptions {
    return {
        grid: {
            borderColor: cssColor('border'),
            padding: { left: 8, right: 8, top: -16 },
        },
        legend: { show: false },
        dataLabels: { enabled: false },
        fill: { opacity: 1 },
        xaxis: {
            categories: SHORT_MONTHS.slice(0, series[0]?.values.length ?? 0),
            axisBorder: { show: false },
            axisTicks: { show: false },
            tooltip: { enabled: false },
            labels: {
                rotate: 0,
                hideOverlappingLabels: false,
                // Twelve names do not fit on a phone; the tooltip has them in full.
                formatter: (month: string) =>
                    window.innerWidth < 640 ? String(month).charAt(0) : month,
            },
        },
    };
}

/** Columns start at zero, so their height can be compared. */
function MoneyColumns({
    series,
    target,
    filter,
    label,
    height,
}: ChartProps & { target: Values }) {
    const last = series.length - 1;
    const targets = toUnit(target, 1e9);
    const isMissing = !hasTarget(target);

    return (
        <div>
            <Legend
                series={series}
                filter={filter}
                target={isMissing ? undefined : 'solid'}
            />
            <Chart
                label={label}
                height={height}
                dependency={JSON.stringify([
                    series,
                    target,
                    filter.availableYears,
                    height,
                ])}
                options={() => {
                    const common = commonOptions(series);
                    const all = series.flatMap((item) => item.values);
                    const hasLoss = all.some((value) => (value ?? 0) < 0);

                    return {
                        ...common,
                        chart: { type: 'bar', height },
                        series: series.map((item, index) => ({
                            name: String(item.year),
                            data: toUnit(item.values, 1e9).map(
                                (value, month) => {
                                    const goal = targets[month];

                                    return {
                                        x: SHORT_MONTHS[month],
                                        y: value,
                                        goals:
                                            index === last && goal !== null
                                                ? [
                                                      {
                                                          name: `Target ${item.year}`,
                                                          value: goal,
                                                          strokeHeight: 2,
                                                          strokeWidth:
                                                              series.length > 2
                                                                  ? 5
                                                                  : 8,
                                                          strokeColor:
                                                              cssColor(
                                                                  'foreground',
                                                              ),
                                                      },
                                                  ]
                                                : undefined,
                                    };
                                },
                            ),
                        })),
                        colors: series.map((item) =>
                            cssColor(yearColor(item.year, filter)),
                        ),
                        plotOptions: {
                            bar: {
                                columnWidth: '68%',
                                borderRadius: 2,
                                borderRadiusApplication: 'end',
                            },
                        },
                        stroke: {
                            show: true,
                            width: 1,
                            colors: ['transparent'],
                        },
                        states: {
                            active: { filter: { type: 'none' } },
                        },
                        yaxis: {
                            min: hasLoss ? undefined : 0,
                            labels: {
                                formatter: (value: number) =>
                                    formatNumber(
                                        value,
                                        Math.abs(value) < 10 && value % 1 !== 0
                                            ? 1
                                            : 0,
                                    ),
                            },
                        },
                        tooltip: {
                            x: { formatter: monthName },
                            shared: true,
                            intersect: false,
                            y: {
                                formatter: (value?: number | null) =>
                                    value === null || value === undefined
                                        ? '—'
                                        : `Rp ${formatNumber(value, 1)} miliar`,
                            },
                        },
                    };
                }}
            />
        </div>
    );
}

function panelOptions(
    item: YearSeries,
    filter: Filter,
    height: number,
): ApexOptions {
    // Small months vanish next to a large one, so each is written out where
    // there is room for it; the axis takes over on a phone.
    const isWide = window.innerWidth >= 640;

    return {
        ...commonOptions([item]),
        chart: { type: 'bar', height },
        series: [{ name: String(item.year), data: item.values }],
        colors: [cssColor(yearColor(item.year, filter))],
        plotOptions: {
            bar: {
                columnWidth: '50%',
                borderRadius: 2,
                borderRadiusApplication: 'end',
                dataLabels: { position: 'top' },
            },
        },
        dataLabels: {
            enabled: isWide,
            offsetY: -18,
            style: {
                fontSize: '10px',
                fontWeight: 500,
                colors: [cssColor('foreground')],
            },
            formatter: (value) =>
                typeof value === 'number' ? formatNumber(value) : '',
        },
        states: { active: { filter: { type: 'none' } } },
        yaxis: {
            show: !isWide,
            min: 0,
            max: isWide
                ? (highest: number) => Math.max(1, highest * 1.2)
                : undefined,
            tickAmount: 3,
            labels: { formatter: (value: number) => formatNumber(value) },
        },
        tooltip: {
            x: { formatter: monthName },
            shared: true,
            intersect: false,
            y: {
                formatter: (value?: number | null) =>
                    value === null || value === undefined
                        ? '—'
                        : `${formatNumber(value)} orang`,
            },
        },
    };
}

/** Every year has its own scale: one extreme year would flatten the others. */
function YearPanels({ series, filter, label, height }: ChartProps) {
    const panel = Math.max(140, Math.floor(height / series.length));

    return (
        <div className="flex flex-col gap-2">
            {series.map((item) => (
                <div key={item.year}>
                    <Legend series={[item]} filter={filter} />
                    {item.values.some((value) => value !== null) ? (
                        <Chart
                            label={`${label} ${item.year}`}
                            height={panel}
                            dependency={JSON.stringify([
                                item,
                                filter.availableYears,
                                panel,
                            ])}
                            options={() => panelOptions(item, filter, panel)}
                        />
                    ) : (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                            Belum ada data TAD {item.year}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
}

/** Straight lines, because a curve suggests values between the months. */
function CostLines({
    series,
    target,
    filter,
    label,
    height,
}: ChartProps & { target: Values }) {
    const lastIndex = series.length - 1;
    const isMissing = !hasTarget(target);

    const isOver = (value: number | null, month: number) => {
        const limit = target[month];

        // Compared as shown, with two decimals.
        return (
            value !== null &&
            limit !== null &&
            Math.round(value * 10000) > Math.round(limit * 10000)
        );
    };

    const overLimit = (series[lastIndex]?.values ?? []).some(isOver);

    return (
        <div>
            <Legend
                series={series}
                filter={filter}
                target={isMissing ? undefined : 'dashed'}
            />
            <Chart
                label={label}
                height={height}
                dependency={JSON.stringify([
                    series,
                    target,
                    filter.availableYears,
                    height,
                ])}
                options={() => {
                    const lines = series.map((item) => ({
                        name: String(item.year),
                        data: toUnit(item.values, 0.01),
                    }));
                    const colors = series.map((item) =>
                        cssColor(yearColor(item.year, filter)),
                    );

                    if (!isMissing) {
                        lines.push({
                            name: `Target ${series[lastIndex].year}`,
                            data: toUnit(target, 0.01),
                        });
                        colors.push(cssColor('foreground'));
                    }

                    return {
                        ...commonOptions(series),
                        chart: { type: 'line', height },
                        series: lines,
                        colors,
                        stroke: {
                            width: 2,
                            curve: 'straight',
                            dashArray: lines.map((_, index) =>
                                index > lastIndex ? 5 : 0,
                            ),
                        },
                        markers: {
                            size: lines.map((_, index) =>
                                index > lastIndex ? 0 : 4,
                            ),
                            strokeColors: cssColor('card'),
                            strokeWidth: 2,
                            hover: { sizeOffset: 2 },
                            discrete: (series[lastIndex]?.values ?? []).flatMap(
                                (value, month) =>
                                    isOver(value, month)
                                        ? [
                                              {
                                                  seriesIndex: lastIndex,
                                                  dataPointIndex: month,
                                                  fillColor: cssColor('danger'),
                                                  strokeColor: cssColor('card'),
                                                  size: 5,
                                              },
                                          ]
                                        : [],
                            ),
                        },
                        yaxis: {
                            labels: {
                                formatter: (value: number) =>
                                    `${formatNumber(value, 1)}%`,
                            },
                        },
                        tooltip: {
                            x: { formatter: monthName },
                            shared: true,
                            intersect: false,
                            y: {
                                formatter: (value?: number | null) =>
                                    value === null || value === undefined
                                        ? '—'
                                        : `${formatNumber(value, 2)}%`,
                            },
                        },
                    };
                }}
            />
            {overLimit && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="size-2.5 rounded-full bg-danger" />
                    {series[lastIndex].year} lewat batas target
                </p>
            )}
        </div>
    );
}
