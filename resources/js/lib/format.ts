const LOCALE = 'id-ID';
const EMPTY = '—';

export const MONTHS = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

export const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3));

type Value = number | null | undefined;

export function formatNumber(value: Value, digits = 0): string {
    if (value === null || value === undefined) {
        return EMPTY;
    }

    const text = value.toLocaleString(LOCALE, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });

    // A tiny negative number rounds to "-0".
    return /^-[0.,]+$/.test(text) ? text.slice(1) : text;
}

/** Rupiah shortened to T (triliun), M (miliar) or Jt (juta). */
export function formatMoney(value: Value): string {
    if (value === null || value === undefined) {
        return EMPTY;
    }

    // Units are chosen after rounding, so 999,96 miliar becomes 1,00 T and not 1.000,0 M.
    const size = Math.abs(value);

    if (size >= 999.95e9) {
        return `${formatNumber(value / 1e12, 2)} T`;
    }

    if (size >= 999.95e6) {
        return `${formatNumber(value / 1e9, 1)} M`;
    }

    if (size >= 999_950) {
        return `${formatNumber(value / 1e6, 1)} Jt`;
    }

    return formatNumber(value);
}

export function formatPercent(value: Value, digits = 1): string {
    return value === null || value === undefined
        ? EMPTY
        : `${formatNumber(value * 100, digits)}%`;
}

export function formatDate(value: string | null): string {
    return value === null
        ? EMPTY
        : new Intl.DateTimeFormat(LOCALE, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'Asia/Jakarta',
          }).format(new Date(value));
}

export function formatDateTime(value: string | null): string {
    return value === null
        ? EMPTY
        : new Intl.DateTimeFormat(LOCALE, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jakarta',
          }).format(new Date(value));
}

export function formatFileSize(bytes: number): string {
    return bytes >= 1024 * 1024
        ? `${formatNumber(bytes / 1024 / 1024, 1)} MB`
        : `${formatNumber(Math.ceil(bytes / 1024))} KB`;
}
