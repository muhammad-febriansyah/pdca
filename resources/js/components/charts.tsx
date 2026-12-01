import type { ApexOptions } from 'apexcharts';
import { useState } from 'react';
import { ChangeBadge } from '@/components/change-badge';
import { Chart } from '@/components/chart';
import { GapBars } from '@/components/gap-bars';
import type { PlotArea } from '@/components/gap-bars';
import { cssColor, yearColor } from '@/lib/chart-colors';
import {
    formatMoney,
    formatNumber,
    formatPercent,
    MONTHS,
    SHORT_MONTHS,
} from '@/lib/format';
import type { Filter, Trend, YearSeries } from '@/types/dashboard';

export type TrendMetric = 'revenue' | 'grossMargin' | 'tad' | 'cost';

type Values = (number | null)[];

const toUnit = (values: Values, divide: number): Values =>
    values.map((value) => (value === null ? null : value / divide));

/** Lines with the distance to the target below them; headcount as columns per year. */
export function TrendChart({
    trend,
    metric,
    filter,
    label,
    hasSummary = false,
    height = 250,
}: {
    trend: Trend;
    metric: TrendMetric;
    filter: Filter;
    label: string;
    /** Show the totals above the chart. */
    hasSummary?: boolean;
    height?: number;
}) {
    const series = trend[metric];
    const target = metric === 'tad' ? [] : trend.targets[metric];
    const last = series[series.length - 1]?.values ?? [];
    const gaps = last.map((value, month) => gap(value, target[month]));

    return (
        <div className="flex flex-col gap-3">
            {hasSummary && (
                <Summary
                    trend={trend}
                    metric={metric}
                    filter={filter}
                    gaps={gaps}
                />
            )}
            {metric === 'tad' ? (
                <YearPanels
                    series={series}
                    filter={filter}
                    label={label}
                    height={height}
                />
            ) : (
                <TrendLines
                    series={series}
                    target={target}
                    gaps={gaps}
                    unit={metric === 'cost' ? PERCENT : BILLION}
                    filter={filter}
                    label={label}
                    height={height}
                />
            )}
        </div>
    );
}

type Unit = {
    divide: number;
    lowerIsBetter: boolean;
    gapTitle: string;
    /** Fewest decimals that still tell the values apart. */
    axis: (value: number, span: number) => string;
    tooltip: (value: number) => string;
    gap: (value: number, largest: number) => string;
};

const signed = (value: number, digits: number) =>
    `${value > 0 ? '+' : ''}${formatNumber(value, digits)}`;

/** More decimals for small amounts, so no gap is written as "0". */
function gapDigits(value: number, largest: number, start: number): number {
    const digits = largest < 1 ? Math.max(2, start) : start;

    return value !== 0 && Math.abs(value) < 0.5 / 10 ** digits
        ? digits + 1
        : digits;
}

const BILLION: Unit = {
    divide: 1e9,
    lowerIsBetter: false,
    gapTitle: 'terhadap target, Rp miliar',
    axis: (value, span) => formatNumber(value, span < 1 ? 2 : span < 4 ? 1 : 0),
    tooltip: (value) =>
        `Rp ${formatNumber(value, Math.abs(value) < 10 ? 2 : 1)} miliar`,
    gap: (value, largest) => signed(value, gapDigits(value, largest, 1)),
};

const PERCENT: Unit = {
    divide: 0.01,
    lowerIsBetter: true,
    gapTitle: 'terhadap batas target, poin persen',
    axis: (value, span) => `${formatNumber(value, span < 0.4 ? 2 : 1)}%`,
    tooltip: (value) => `${formatNumber(value, 2)}%`,
    gap: (value) => signed(value, gapDigits(value, 1, 2)),
};

function gap(
    value: number | null | undefined,
    target: number | null | undefined,
): number | null {
    return value === null ||
        value === undefined ||
        target === null ||
        target === undefined
        ? null
        : value - target;
}

function Summary({
    trend,
    metric,
    filter,
    gaps,
}: {
    trend: Trend;
    metric: TrendMetric;
    filter: Filter;
    gaps: Values;
}) {
    const { value, change } = trend.summary[metric];
    const isCost = metric === 'cost';
    const year = filter.years[filter.years.length - 1];
    const known = gaps.filter((item) => item !== null);
    const reached = known.filter((item) => (isCost ? item <= 0 : item >= 0));
    const shown =
        metric === 'tad'
            ? formatNumber(value)
            : isCost
              ? formatPercent(value, 2)
              : formatMoney(value);

    return (
        <dl className="flex flex-wrap gap-x-8 gap-y-3 [&_dd]:flex [&_dd]:min-h-8 [&_dd]:items-center [&_dd]:text-2xl [&_dd]:leading-8 [&_dd]:font-bold [&_dt]:text-xs [&_dt]:text-muted-foreground [&>div]:flex [&>div]:flex-col-reverse">
            <div>
                <dt>
                    {metric === 'tad'
                        ? `${MONTHS[filter.month - 1]} ${year}`
                        : `${year}, s.d. ${MONTHS[filter.month - 1]}`}
                </dt>
                <dd>{shown}</dd>
            </div>
            {filter.years.length > 1 && (
                <div>
                    <dt>Dibanding {filter.years[0]}</dt>
                    <dd>
                        <ChangeBadge
                            value={change}
                            lowerIsBetter={isCost}
                            unit={isCost ? 'point' : 'percent'}
                        />
                    </dd>
                </div>
            )}
            {known.length > 0 && (
                <div>
                    <dt>
                        {isCost ? 'Bulan dalam batas' : 'Bulan capai target'}
                    </dt>
                    <dd>
                        {reached.length}
                        <span className="ml-1 text-sm font-medium text-muted-foreground">
                            dari {known.length}
                        </span>
                    </dd>
                </div>
            )}
        </dl>
    );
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
    target?: boolean;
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
                    <span className="w-4 border-t-2 border-dashed border-foreground" />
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

/** The drawing area is only known to the chart itself, once it has rendered. */
function plotArea(chart: unknown): PlotArea {
    const { globals } = (
        chart as { w: { globals: { translateX: number; gridWidth: number } } }
    ).w;

    return { left: globals.translateX, width: globals.gridWidth };
}

/**
 * The last year stands out, earlier years are context. Straight lines, because
 * a curve suggests values between the months.
 */
function TrendLines({
    series,
    target,
    gaps,
    unit,
    filter,
    label,
    height,
}: ChartProps & { target: Values; gaps: Values; unit: Unit }) {
    const [plot, setPlot] = useState<PlotArea | null>(null);
    const last = series.length - 1;
    const isMissing = !hasTarget(target);
    const lines = series.map((item) => ({
        name: String(item.year),
        data: toUnit(item.values, unit.divide),
    }));
    const unitGaps = toUnit(gaps, unit.divide);
    const largestGap = Math.max(
        0,
        ...unitGaps.map((value) => Math.abs(value ?? 0)),
    );

    if (!isMissing) {
        lines.push({
            name: `Target ${series[last].year}`,
            data: toUnit(target, unit.divide),
        });
    }

    const points = lines
        .flatMap((line) => line.data)
        .filter((value) => value !== null);
    const span = Math.max(...points) - Math.min(...points);
    const follow = (chart: unknown) => {
        const next = plotArea(chart);

        setPlot((current) =>
            current?.left === next.left && current.width === next.width
                ? current
                : next,
        );
    };

    return (
        <div>
            <Legend series={series} filter={filter} target={!isMissing} />
            <Chart
                label={label}
                height={height}
                dependency={JSON.stringify([
                    series,
                    target,
                    filter.availableYears,
                    height,
                    unit.divide,
                ])}
                options={() => {
                    const common = commonOptions(series);
                    const colors = series.map((item) =>
                        cssColor(yearColor(item.year, filter)),
                    );

                    return {
                        ...common,
                        grid: {
                            ...common.grid,
                            padding: {
                                left: 20,
                                right: 20,
                                top: -16,
                                bottom: -8,
                            },
                        },
                        chart: {
                            type: 'line',
                            height,
                            events: { mounted: follow, updated: follow },
                        },
                        series: lines,
                        colors: isMissing
                            ? colors
                            : [...colors, cssColor('foreground')],
                        stroke: {
                            width: lines.map((_, index) =>
                                index === last ? 3 : index > last ? 1.5 : 2,
                            ),
                            curve: 'straight',
                            dashArray: lines.map((_, index) =>
                                index > last ? 5 : 0,
                            ),
                        },
                        markers: {
                            // A single month has no line, so every series needs its dot.
                            size: lines.map((line, index) =>
                                index === last
                                    ? 4.5
                                    : line.data.length > 1
                                      ? 0
                                      : index > last
                                        ? 2.5
                                        : 4.5,
                            ),
                            strokeColors: cssColor('card'),
                            strokeWidth: 2,
                            hover: { sizeOffset: 2 },
                        },
                        yaxis: {
                            tickAmount: 4,
                            labels: {
                                minWidth: 44,
                                formatter: (value: number) =>
                                    unit.axis(value, span),
                            },
                        },
                        tooltip: {
                            shared: true,
                            intersect: false,
                            x: { formatter: monthName },
                            y: {
                                formatter: (value?: number | null) =>
                                    value === null || value === undefined
                                        ? '—'
                                        : unit.tooltip(value),
                            },
                        },
                    };
                }}
            />
            <GapBars
                title={`Selisih ${series[last]?.year} ${unit.gapTitle}`}
                gaps={unitGaps}
                plot={plot}
                format={(value) => unit.gap(value, largestGap)}
                lowerIsBetter={unit.lowerIsBetter}
            />
        </div>
    );
}
