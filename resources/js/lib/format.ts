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
    return value === null || value === undefined
        ? EMPTY
        : value.toLocaleString(LOCALE, {
              minimumFractionDigits: digits,
              maximumFractionDigits: digits,
          });
}

/** Rupiah shortened to T (triliun), M (miliar) or Jt (juta). */
export function formatMoney(value: Value): string {
    if (value === null || value === undefined) {
        return EMPTY;
    }

    const size = Math.abs(value);

    if (size >= 1e12) {
        return `${formatNumber(value / 1e12, 2)} T`;
    }

    if (size >= 1e9) {
        return `${formatNumber(value / 1e9, 1)} M`;
    }

    if (size >= 1e6) {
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
