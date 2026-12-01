import { Chart } from '@/components/chart';
import { cssColor, resolveColor } from '@/lib/chart-colors';
import { formatMoney, formatPercent } from '@/lib/format';

export type Contribution = {
    name: string;
    color: string;
    value: number;
    share: number | null;
    isRest: boolean;
};

const HEIGHT = 300;

/** Slanted names need room on the left; the tooltip has them in full. */
function shorten(name: string): string {
    return name.length > 11 ? `${name.slice(0, 10).trimEnd()}…` : name;
}

/** Largest first; what no LOB covers always comes last. */
export function ContributionChart({ items }: { items: Contribution[] }) {
    if (items.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada Revenue untuk periode ini.
            </p>
        );
    }

    const sorted = [...items].sort(
        (a, b) => Number(a.isRest) - Number(b.isRest) || b.value - a.value,
    );
    const hasLoss = items.some((item) => item.value < 0);
    const isLong = items.length > 7;
    const label = sorted
        .map((item) => `${item.name} ${formatPercent(item.share)}`)
        .join(', ');

    return (
        <Chart
            label={`Kontribusi Revenue: ${label}`}
            height={HEIGHT}
            dependency={JSON.stringify(sorted)}
            options={() => {
                const isCrowded = isLong || window.innerWidth < 480;

                return {
                    chart: { type: 'bar', height: HEIGHT },
                    series: [
                        {
                            name: 'Revenue',
                            data: sorted.map((item) => item.value / 1e9),
                        },
                    ],
                    colors: sorted.map((item) => resolveColor(item.color)),
                    plotOptions: {
                        bar: {
                            distributed: true,
                            columnWidth: '58%',
                            borderRadius: 4,
                            borderRadiusApplication: 'end',
                            dataLabels: { position: 'top' },
                        },
                    },
                    fill: { opacity: 1 },
                    legend: { show: false },
                    states: { active: { filter: { type: 'none' } } },
                    grid: {
                        show: false,
                        padding: {
                            left: isCrowded ? 34 : 0,
                            right: 0,
                            top: -16,
                        },
                    },
                    dataLabels: {
                        enabled: true,
                        offsetY: -20,
                        style: {
                            fontSize: isCrowded ? '10px' : '12px',
                            fontWeight: 600,
                            colors: [cssColor('foreground')],
                        },
                        formatter: (_, options: { dataPointIndex: number }) =>
                            formatPercent(
                                sorted[options.dataPointIndex]?.share ?? null,
                            ),
                    },
                    xaxis: {
                        categories: sorted.map((item) =>
                            isCrowded
                                ? shorten(item.name)
                                : [item.name, formatMoney(item.value)],
                        ),
                        axisBorder: { show: true, color: cssColor('border') },
                        axisTicks: { show: false },
                        labels: {
                            rotate: isCrowded ? -45 : 0,
                            rotateAlways: isCrowded,
                            hideOverlappingLabels: false,
                            trim: false,
                            style: { fontSize: '11px' },
                        },
                    },
                    // Every column carries its own figures, so there is no axis to read.
                    yaxis: {
                        show: false,
                        min: hasLoss ? undefined : 0,
                        max: (highest: number) =>
                            Math.max(0.001, highest * 1.15),
                    },
                    tooltip: {
                        x: {
                            formatter: (
                                _: number,
                                options?: { dataPointIndex?: number },
                            ) =>
                                sorted[options?.dataPointIndex ?? -1]?.name ??
                                '',
                        },
                        y: {
                            formatter: (
                                _: number,
                                options?: { dataPointIndex?: number },
                            ) => {
                                const item =
                                    sorted[options?.dataPointIndex ?? -1];

                                return item
                                    ? `Rp ${formatMoney(item.value)} (${formatPercent(item.share)})`
                                    : '';
                            },
                        },
                    },
                };
            }}
        />
    );
}
