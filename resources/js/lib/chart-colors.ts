import type { Filter } from '@/types/dashboard';

/** Colors belong to a year or a LOB, so filtering never repaints what stays visible. */
export function yearColor(year: number, filter: Filter): string {
    const index = filter.availableYears.indexOf(year);

    return index <= 0 ? 'chart-neutral' : `chart-${((index - 1) % 8) + 1}`;
}

export function cssColor(token: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(`--${token}`)
        .trim();
}

export type Tone = 'success' | 'warning' | 'danger';

export function achievementTone(value: number, lowerIsBetter = false): Tone {
    if (lowerIsBetter) {
        return value <= 1 ? 'success' : 'danger';
    }

    if (value >= 1) {
        return 'success';
    }

    return value >= 0.75 ? 'warning' : 'danger';
}

/** The fill behind a tone; warning text is too dark to read as a bar. */
export function toneToken(tone: Tone): string {
    return tone === 'warning' ? 'chart-8' : tone;
}
