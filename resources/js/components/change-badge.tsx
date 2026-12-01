import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatNumber, formatPercent } from '@/lib/format';

export function ChangeBadge({
    value,
    lowerIsBetter = false,
    unit = 'percent',
}: {
    value: number | null;
    lowerIsBetter?: boolean;
    /** "point" shows the difference between two percentages. */
    unit?: 'percent' | 'point';
}) {
    if (value === null) {
        return <Badge variant="muted">—</Badge>;
    }

    const size =
        unit === 'point'
            ? `${formatNumber(Math.abs(value) * 100, 2)} pp`
            : formatPercent(Math.abs(value));

    // Judged as shown: "pp" has two decimals, a percentage has one.
    const smallest = unit === 'point' ? 0.00005 : 0.0005;

    if (Math.abs(value) < smallest) {
        return (
            <Badge variant="muted">
                <Minus /> Tetap
            </Badge>
        );
    }

    const isGood = lowerIsBetter ? value < 0 : value > 0;

    return (
        <Badge variant={isGood ? 'success' : 'danger'}>
            {value > 0 ? <TrendingUp /> : <TrendingDown />}
            {value > 0 ? 'Naik' : 'Turun'} {size}
        </Badge>
    );
}
