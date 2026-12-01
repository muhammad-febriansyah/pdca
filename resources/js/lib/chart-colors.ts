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

/** A LOB color is a palette token or a custom code such as "#0f766e". */
export function fillColor(color: string): string {
    return color.startsWith('#') ? color : `var(--${color})`;
}

/** The same color as a code, for a chart that cannot read CSS variables. */
export function resolveColor(color: string): string {
    return color.startsWith('#') ? color : cssColor(color);
}

function channels(color: string): number[] | null {
    const code = resolveColor(color);

    return /^#[0-9a-f]{6}$/i.test(code)
        ? [1, 3, 5].map((at) => parseInt(code.slice(at, at + 2), 16))
        : null;
}

/** Weighted RGB distance, close to how different two colors look. */
export function isSimilarColor(one: string, other: string): boolean {
    const a = channels(one);
    const b = channels(other);

    if (a === null || b === null) {
        return false;
    }

    const mean = (a[0] + b[0]) / 2;
    const [red, green, blue] = a.map((value, at) => (value - b[at]) ** 2);

    return (
        Math.sqrt(
            (2 + mean / 256) * red +
                4 * green +
                (2 + (255 - mean) / 256) * blue,
        ) < 70
    );
}

export type Tone = 'success' | 'warning' | 'danger';

export function achievementTone(value: number, lowerIsBetter = false): Tone {
    // Judged as shown, with one decimal, so "100,0%" never looks missed.
    const shown = Math.round(value * 1000) / 1000;

    if (lowerIsBetter) {
        return shown <= 1 ? 'success' : 'danger';
    }

    if (shown >= 1) {
        return 'success';
    }

    return shown >= 0.75 ? 'warning' : 'danger';
}

/** The fill behind a tone; warning text is too dark to read as a bar. */
export function toneToken(tone: Tone): string {
    return tone === 'warning' ? 'chart-8' : tone;
}
