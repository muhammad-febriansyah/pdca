import { Chart } from '@/components/chart';
import {
    achievementTone,
    cssColor,
    toneToken,
    yearColor,
} from '@/lib/chart-colors';
import {
    formatMoney,
    formatNumber,
    formatPercent,
    SHORT_MONTHS,
} from '@/lib/format';
import type { Filter, YearSeries } from '@/types/dashboard';

type Unit = 'billion' | 'people' | 'percent';

const UNITS: Record<Unit, { divide: number; digits: number; suffix: string }> =
    {
        billion: { divide: 1e9, digits: 1, suffix: ' miliar' },
        people: { divide: 1, digits: 0, suffix: ' orang' },
        percent: { divide: 0.01, digits: 2, suffix: '%' },
    };

export function TrendChart({
    series,
    filter,
    unit,
    label,
    height = 280,
}: {
    series: YearSeries[];
    filter: Filter;
    unit: Unit;
    label: string;
    height?: number;
}) {
    const { divide, digits, suffix } = UNITS[unit];
    const prefix = unit === 'billion' ? 'Rp ' : '';

    return (
        <Chart
            label={label}
            height={height}
            dependency={JSON.stringify([series, unit, filter.availableYears])}
            options={() => ({
                chart: { type: 'line', height },
                series: series.map((item) => ({
                    name: String(item.year),
                    data: item.values.map((value) =>
                        value === null ? null : value / divide,
                    ),
                })),
                colors: series.map((item) =>
                    cssColor(yearColor(item.year, filter)),
                ),
                stroke: { width: 2.5, curve: 'monotoneCubic' },
                markers: {
                    size: 3,
                    strokeWidth: 0,
                    hover: { size: 5 },
                },
                grid: {
                    borderColor: cssColor('border'),
                    padding: { left: 8, right: 8 },
                },
                legend: {
                    position: 'top',
                    horizontalAlign: 'left',
                    showForSingleSeries: true,
                    markers: {
                        size: 6,
                        shape: 'square',
                        offsetX: -4,
                        strokeWidth: 0,
                    },
                },
                xaxis: {
                    categories: SHORT_MONTHS.slice(
                        0,
                        series[0]?.values.length ?? 0,
                    ),
                    axisBorder: { show: false },
                    axisTicks: { show: false },
                    tooltip: { enabled: false },
                },
                yaxis: {
                    labels: {
                        formatter: (value: number) =>
                            formatNumber(value, unit === 'percent' ? 1 : 0),
                    },
                },
                tooltip: {
                    shared: true,
                    intersect: false,
                    y: {
                        formatter: (value?: number | null) =>
                            value === null || value === undefined
                                ? '—'
                                : `${prefix}${formatNumber(value, digits)}${suffix}`,
                    },
                },
                dataLabels: { enabled: false },
            })}
        />
    );
}

export function DonutChart({
    items,
    total,
}: {
    items: { name: string; color: string; value: number }[];
    total: number | null;
}) {
    return (
        <Chart
            label="Kontribusi Revenue per LOB"
            height={220}
            className="w-55 shrink-0"
            dependency={JSON.stringify([items, total])}
            options={() => ({
                chart: { type: 'donut', height: 220, width: 220 },
                series: items.map((item) => item.value),
                labels: items.map((item) => item.name),
                colors: items.map((item) => cssColor(item.color)),
                stroke: { width: 2, colors: [cssColor('card')] },
                legend: { show: false },
                dataLabels: { enabled: false },
                tooltip: {
                    fillSeriesColor: false,
                    y: {
                        formatter: (value: number) =>
                            `Rp ${formatMoney(value)}`,
                    },
                },
                plotOptions: {
                    pie: {
                        expandOnClick: false,
                        donut: {
                            size: '70%',
                            labels: {
                                show: true,
                                name: { offsetY: 18, fontSize: '12px' },
                                value: {
                                    offsetY: -14,
                                    fontSize: '20px',
                                    fontWeight: 700,
                                    color: cssColor('foreground'),
                                    formatter: (value: string) =>
                                        formatMoney(Number(value)),
                                },
                                total: {
                                    show: true,
                                    label: 'Revenue',
                                    fontSize: '12px',
                                    color: cssColor('muted-foreground'),
                                    formatter: () => formatMoney(total),
                                },
                            },
                        },
                    },
                },
            })}
        />
    );
}

export function AchievementRing({
    value,
    lowerIsBetter = false,
    label,
}: {
    value: number;
    lowerIsBetter?: boolean;
    label: string;
}) {
    const token = toneToken(achievementTone(value, lowerIsBetter));

    return (
        <Chart
            label={`${label}: ${formatPercent(value)} dari target`}
            height={72}
            className="-mt-1 w-18 shrink-0"
            dependency={`${value}-${token}`}
            options={() => ({
                chart: {
                    type: 'radialBar',
                    height: 72,
                    width: 72,
                    sparkline: { enabled: true },
                },
                series: [Math.min(value * 100, 100)],
                colors: [cssColor(token)],
                stroke: { lineCap: 'round' },
                plotOptions: {
                    radialBar: {
                        hollow: { size: '62%' },
                        track: {
                            background: cssColor('secondary'),
                            margin: 0,
                        },
                        dataLabels: {
                            name: { show: false },
                            value: {
                                offsetY: 4,
                                fontSize: '12px',
                                fontWeight: 600,
                                color: cssColor('foreground'),
                                formatter: () => formatPercent(value, 0),
                            },
                        },
                    },
                },
            })}
        />
    );
}
