import { Progress } from '@/components/ui/progress';
import { achievementTone, toneToken } from '@/lib/chart-colors';
import { formatPercent } from '@/lib/format';

export function AchievementBar({
    value,
    lowerIsBetter = false,
}: {
    value: number | null;
    lowerIsBetter?: boolean;
}) {
    if (value === null) {
        return <span className="text-muted-foreground">—</span>;
    }

    const token = toneToken(achievementTone(value, lowerIsBetter));

    return (
        <div className="flex min-w-28 items-center gap-2.5">
            <Progress
                aria-label={`Pencapaian ${formatPercent(value)}`}
                value={Math.max(0, Math.min(value * 100, 100))}
                style={
                    { '--progress': `var(--${token})` } as React.CSSProperties
                }
            />
            <span className="text-xs font-semibold">
                {formatPercent(value)}
            </span>
        </div>
    );
}
