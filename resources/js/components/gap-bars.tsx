import { SHORT_MONTHS } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Where the line chart above has drawn its first and last month. */
export type PlotArea = { left: number; width: number };

const MAX_BAR = 44;
const LABEL_SPACE = 32;

/** Distance to the target per month, right below the months of the line chart. */
export function GapBars({
    title,
    gaps,
    plot,
    format,
    lowerIsBetter = false,
}: {
    title: string;
    gaps: (number | null)[];
    plot: PlotArea | null;
    format: (gap: number) => string;
    lowerIsBetter?: boolean;
}) {
    const known = gaps.filter((gap) => gap !== null);

    if (known.length === 0) {
        return null;
    }

    const highest = Math.max(0, ...known);
    const lowest = Math.min(0, ...known);
    const largest = Math.max(highest, -lowest) || 1;
    const size = (gap: number) => (Math.abs(gap) / largest) * MAX_BAR;
    const spacing = plot ? plot.width / Math.max(1, gaps.length - 1) : 0;
    const hasLabels = gaps.length === 1 || spacing >= LABEL_SPACE;
    const labelSize = hasLabels ? 16 : 2;
    const zero = size(highest) + labelSize;

    return (
        <figure className="m-0 mt-1">
            <figcaption className="text-xs text-muted-foreground">
                {title}
            </figcaption>
            <ul
                className="relative mt-1"
                style={{ height: zero + size(lowest) + labelSize }}
            >
                {plot && (
                    <li
                        aria-hidden="true"
                        className="absolute h-px bg-muted-foreground/40"
                        style={{
                            top: zero,
                            left: plot.left,
                            width: plot.width,
                        }}
                    />
                )}
                {plot &&
                    gaps.map((gap, month) => {
                        if (gap === null) {
                            return null;
                        }

                        const isGood = lowerIsBetter ? gap <= 0 : gap >= 0;
                        const height = Math.max(1, size(gap));
                        const center =
                            gaps.length === 1
                                ? plot.left + plot.width / 2
                                : plot.left + spacing * month;

                        return (
                            <li
                                key={month}
                                title={`${SHORT_MONTHS[month]}: ${format(gap)}`}
                                className={cn(
                                    'absolute flex -translate-x-1/2 items-center text-[10px] leading-4 font-medium whitespace-nowrap',
                                    gap >= 0 ? 'flex-col' : 'flex-col-reverse',
                                )}
                                style={{
                                    left: center,
                                    top:
                                        gap >= 0
                                            ? zero - height - labelSize
                                            : zero,
                                }}
                            >
                                <span
                                    className={cn(
                                        !hasLabels && 'sr-only',
                                        hasLabels && 'h-4',
                                    )}
                                >
                                    <span className="sr-only">
                                        {SHORT_MONTHS[month]}{' '}
                                    </span>
                                    {format(gap)}
                                </span>
                                <span
                                    className={cn(
                                        'block rounded-[2px]',
                                        isGood ? 'bg-success' : 'bg-danger',
                                    )}
                                    style={{
                                        height,
                                        width: Math.max(
                                            4,
                                            Math.min(
                                                22,
                                                (spacing || 22) * 0.55,
                                            ),
                                        ),
                                        marginTop:
                                            gap >= 0 && !hasLabels
                                                ? labelSize
                                                : undefined,
                                    }}
                                />
                            </li>
                        );
                    })}
            </ul>
        </figure>
    );
}
