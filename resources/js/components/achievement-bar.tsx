import { CircleCheck, TriangleAlert } from 'lucide-react';
import { achievementTone, toneToken } from '@/lib/chart-colors';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

/** The bar runs past the target, so reaching 102% and 110% looks different. */
const SCALE = 1.2;

export function AchievementBar({
    value,
    lowerIsBetter = false,
    detail = false,
}: {
    value: number | null;
    lowerIsBetter?: boolean;
    /** Say in words how far the target was passed or missed. */
    detail?: boolean;
}) {
    if (value === null) {
        return <span className="text-muted-foreground">—</span>;
    }

    const tone = achievementTone(value, lowerIsBetter);
    const width = Math.max(0, Math.min(value / SCALE, 1)) * 100;

    const bar = (
        <span
            role="img"
            aria-label={`Pencapaian ${formatPercent(value)} dari target`}
            className="relative block h-2.5 min-w-16 flex-1 rounded-sm bg-secondary"
        >
            <span
                className="absolute inset-y-0 left-0 rounded-sm"
                style={{
                    width: `${width}%`,
                    background: `var(--${toneToken(tone)})`,
                }}
            />
            <span
                className="absolute -inset-y-1 w-0.5 bg-foreground"
                style={{ left: `${100 / SCALE}%` }}
            />
        </span>
    );

    if (!detail) {
        return (
            <div className="flex min-w-32 items-center gap-2.5">
                {bar}
                <span className="text-xs font-semibold">
                    {formatPercent(value)}
                </span>
            </div>
        );
    }

    const Icon = tone === 'success' ? CircleCheck : TriangleAlert;

    return (
        <div className="flex w-full flex-col gap-2">
            <div className="flex">{bar}</div>
            <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
                <strong>{formatPercent(value)}</strong>
                <span
                    className={cn(
                        'flex items-center gap-1 font-medium [&_svg]:size-3.5',
                        {
                            success: 'text-success',
                            warning: 'text-warning',
                            danger: 'text-danger',
                        }[tone],
                    )}
                >
                    <Icon aria-hidden="true" />
                    {distance(value, lowerIsBetter)}
                </span>
            </span>
        </div>
    );
}

function distance(value: number, lowerIsBetter: boolean): string {
    // Rounded like the percentage next to it, so the two always add up.
    const points = Math.round((value - 1) * 1000) / 1000;

    if (points === 0) {
        return 'Sesuai target';
    }

    const size = formatPercent(Math.abs(points));

    if (lowerIsBetter) {
        return points > 0 ? `${size} lewat batas` : `${size} di bawah batas`;
    }

    return points > 0 ? `${size} di atas target` : `${size} di bawah target`;
}
