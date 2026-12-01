import { fillColor } from '@/lib/chart-colors';
import { formatMoney, formatPercent } from '@/lib/format';

export type Contribution = {
    name: string;
    color: string;
    value: number;
    share: number | null;
    isRest: boolean;
};

/** Largest first; what no LOB covers always comes last. */
export function ContributionBars({ items }: { items: Contribution[] }) {
    const sorted = [...items].sort(
        (a, b) => Number(a.isRest) - Number(b.isRest) || b.value - a.value,
    );
    const largest = Math.max(1, ...items.map((item) => item.value));

    if (items.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada Revenue untuk periode ini.
            </p>
        );
    }

    return (
        <ul className="flex flex-col gap-3 text-sm">
            {sorted.map((item, index) => (
                <li key={index} className="flex flex-col gap-1">
                    <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate">{item.name}</span>
                        <span className="shrink-0 whitespace-nowrap">
                            <span className="text-muted-foreground">
                                {formatMoney(item.value)}
                            </span>{' '}
                            <strong className="inline-block min-w-13 text-right">
                                {formatPercent(item.share)}
                            </strong>
                        </span>
                    </span>
                    <span className="block h-2.5 rounded-sm bg-secondary">
                        <span
                            className="block h-full rounded-sm"
                            style={{
                                width: `${Math.max(0, item.value / largest) * 100}%`,
                                background: fillColor(item.color),
                            }}
                        />
                    </span>
                </li>
            ))}
        </ul>
    );
}
