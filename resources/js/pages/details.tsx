import { Deferred, router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { AchievementBar } from '@/components/achievement-bar';
import { DataTable } from '@/components/data-table';
import type { ActiveFilter, DataTableColumn } from '@/components/data-table';
import { FilterSelect } from '@/components/filter-select';
import { NoDataCard } from '@/components/no-data-card';
import { PageHeader } from '@/components/page-header';
import { TableSkeleton } from '@/components/report-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTableQuery } from '@/hooks/use-table-query';
import { formatMoney, formatNumber, MONTHS } from '@/lib/format';
import { dashboard } from '@/routes';
import { exportMethod, index } from '@/routes/details';
import type { Paginated, TableFilters } from '@/types/table';
import { toast } from 'sonner';

type FinanceRow = {
    year: number;
    month: string;
    list: string;
    target: string | null;
    actual: string | null;
    achievement: string | null;
};
type Finance = {
    labels: string[];
    list: string;
    isMoney: boolean;
    rows: FinanceRow[];
};
type TadRow = Record<string, string | number | null> & { id: number };
type Tad = {
    rows: Paginated<TadRow>;
    filters: TableFilters;
    options: Record<string, string[]>;
};
type Props = {
    hasData: boolean;
    tab: 'finance' | 'tad';
    finance?: Finance | null;
    tad?: Tad | null;
};

export default function Details({ hasData, tab, finance, tad }: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[{ title: 'Dashboard', href: dashboard() }]}
                title="Detail Data"
                description="Data lengkap dari tab Master Finance dan Master Closing TAD."
            />
            {hasData ? (
                <Card>
                    <CardContent className="flex flex-col gap-5">
                        <Tabs
                            value={tab}
                            onValueChange={(value) =>
                                router.get(
                                    index.url(),
                                    { tab: value },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            <TabsList aria-label="Sheet">
                                <TabsTrigger value="finance">
                                    Master Finance
                                </TabsTrigger>
                                <TabsTrigger value="tad">
                                    Master Closing TAD
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                        {tab === 'finance' ? (
                            <Deferred
                                data="finance"
                                fallback={<TableSkeleton />}
                            >
                                {finance ? (
                                    <FinanceTable finance={finance} />
                                ) : (
                                    <TableSkeleton />
                                )}
                            </Deferred>
                        ) : (
                            <Deferred data="tad" fallback={<TableSkeleton />}>
                                {tad ? (
                                    <TadTable tad={tad} />
                                ) : (
                                    <TableSkeleton />
                                )}
                            </Deferred>
                        )}
                    </CardContent>
                </Card>
            ) : (
                <NoDataCard />
            )}
        </>
    );
}

function ExportButton({ query }: { query: Record<string, string> }) {
    return (
        <Button variant="outline" size="sm" asChild>
            <a
                href={exportMethod.url({ query })}
                download
                onClick={() => toast.success('File CSV sedang disiapkan.')}
            >
                <Download /> Export CSV
            </a>
        </Button>
    );
}

function FinanceTable({ finance }: { finance: Finance }) {
    const [search, setSearch] = useState('');
    const [year, setYear] = useState('');
    const years = [...new Set(finance.rows.map((row) => String(row.year)))];
    const keyword = search.toLowerCase();
    const rows = finance.rows.filter(
        (row) =>
            (year === '' || String(row.year) === year) &&
            `${row.list} ${row.month}`.toLowerCase().includes(keyword),
    );
    const isCost =
        /^(opex|employee cost|overhead|marketing|depresiasi|it cost|ratio .*(cost|depresiasi|expense))/i.test(
            finance.list,
        );
    const number = (value: string | null) =>
        value === null ? null : Number(value);
    const show = (value: string | null) =>
        finance.isMoney
            ? formatMoney(number(value))
            : formatNumber(number(value), 4);

    const columns: DataTableColumn<FinanceRow>[] = [
        {
            id: 'year',
            header: 'Tahun',
            cell: (row) => row.year,
            sortValue: (row) => row.year,
        },
        {
            id: 'month',
            header: 'Bulan',
            cell: (row) => row.month,
            sortValue: (row) => MONTHS.indexOf(row.month),
        },
        {
            id: 'list',
            header: 'Indikator',
            cell: (row) => row.list,
            canHide: true,
        },
        {
            id: 'target',
            header: 'Target',
            align: 'right',
            cell: (row) => show(row.target),
            sortValue: (row) => number(row.target),
            canHide: true,
        },
        {
            id: 'actual',
            header: 'Actual',
            align: 'right',
            cell: (row) => show(row.actual),
            sortValue: (row) => number(row.actual),
            canHide: true,
        },
        {
            id: 'achievement',
            header: 'ACH MTD',
            cell: (row) => (
                <AchievementBar
                    value={number(row.achievement)}
                    lowerIsBetter={isCost}
                />
            ),
            sortValue: (row) => number(row.achievement),
            canHide: true,
        },
    ];

    return (
        <DataTable
            data={rows}
            columns={columns}
            rowKey={(row) => `${row.year}-${row.month}`}
            search={{
                placeholder: 'Cari indikator atau bulan',
                value: search,
                onChange: setSearch,
            }}
            filters={
                <>
                    <FilterSelect
                        label="Semua tahun"
                        value={year}
                        onChange={setYear}
                        options={years.map((value) => ({
                            value,
                            label: value,
                        }))}
                    />
                    <Select
                        value={finance.list}
                        onValueChange={(list) =>
                            router.get(
                                index.url(),
                                { tab: 'finance', list },
                                {
                                    only: ['finance'],
                                    preserveState: true,
                                    preserveScroll: true,
                                    replace: true,
                                },
                            )
                        }
                    >
                        <SelectTrigger
                            size="sm"
                            aria-label="Indikator"
                            className="max-w-72 max-md:w-full max-md:max-w-none"
                        >
                            <SelectValue placeholder="Pilih indikator" />
                        </SelectTrigger>
                        <SelectContent className="max-h-80">
                            <SelectGroup>
                                {finance.labels.map((label) => (
                                    <SelectItem key={label} value={label}>
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </>
            }
            activeFilters={
                year === ''
                    ? []
                    : [{ label: `Tahun: ${year}`, onRemove: () => setYear('') }]
            }
            onClearFilters={() => {
                setYear('');
                setSearch('');
            }}
            actions={
                <ExportButton
                    query={{
                        tab: 'finance',
                        list: finance.list,
                        years: year,
                        search,
                    }}
                />
            }
        />
    );
}

const TAD_FILTERS = [
    { key: 'tahun', label: 'Tahun', all: 'Semua tahun' },
    { key: 'periode', label: 'Periode', all: 'Semua periode' },
    { key: 'lob_new', label: 'LOB NEW', all: 'Semua LOB NEW' },
    { key: 'status', label: 'Status', all: 'Semua status' },
    { key: 'area', label: 'Area', all: 'Semua area' },
    { key: 'region', label: 'Region', all: 'Semua region' },
];

const TAD_COLUMNS: [string, string][] = [
    ['klien', 'Klien'],
    ['cabang_klien', 'Cabang klien'],
    ['job', 'Job'],
    ['company', 'Company'],
    ['area', 'Area'],
    ['region', 'Region'],
    ['group_klien', 'Group klien'],
    ['jenis_kontrak', 'Jenis kontrak'],
    ['penanganan', 'Penanganan'],
    ['lob', 'LOB'],
    ['status_kontrak', 'Status kontrak'],
    ['transaksi_tad', 'Transaksi TAD'],
];

function TadTable({ tad }: { tad: Tad }) {
    const query = useTableQuery(tad.filters, ['tad'], { tab: 'tad' });
    const value = (key: string) => String(tad.filters[key] ?? '');

    const columns: DataTableColumn<TadRow>[] = [
        {
            id: 'periode',
            header: 'Periode',
            cell: (row) => `${row.periode} ${row.tahun}`,
            sortValue: () => null,
        },
        {
            id: 'simid',
            header: 'SIMID',
            cell: (row) => row.simid,
            sortValue: () => null,
        },
        {
            id: 'status_pegawai',
            header: 'Status',
            cell: (row) => (
                <Badge
                    variant={
                        row.status_pegawai === 'AKTIF' ? 'success' : 'warning'
                    }
                >
                    {row.status_pegawai}
                </Badge>
            ),
            canHide: true,
        },
        {
            id: 'lob_new',
            header: 'LOB NEW',
            cell: (row) => row.lob_new,
            canHide: true,
        },
        ...TAD_COLUMNS.map(([id, header]): DataTableColumn<TadRow> => ({
            id,
            header,
            cell: (row) => (
                <span
                    className="block max-w-56 truncate"
                    title={String(row[id] ?? '')}
                >
                    {row[id] ?? '—'}
                </span>
            ),
            canHide: true,
        })),
    ];

    const active: ActiveFilter[] = TAD_FILTERS.filter(
        (filter) => value(filter.key) !== '',
    ).map((filter) => ({
        label: `${filter.label}: ${value(filter.key)}`,
        onRemove: () => query.set({ [filter.key]: '' }),
    }));

    return (
        <DataTable
            dense
            data={tad.rows}
            server={query.server}
            columns={columns}
            rowKey={(row) => row.id}
            search={{
                placeholder: 'Cari SIMID',
                value: tad.filters.search,
                onChange: (search) => query.set({ search }),
            }}
            filters={TAD_FILTERS.map((filter) => (
                <FilterSelect
                    key={filter.key}
                    label={filter.all}
                    value={value(filter.key)}
                    options={tad.options[filter.key].map((option) => ({
                        value: option,
                        label: option,
                    }))}
                    onChange={(next) => query.set({ [filter.key]: next })}
                />
            ))}
            activeFilters={active}
            onClearFilters={() =>
                query.set({
                    search: '',
                    ...Object.fromEntries(
                        TAD_FILTERS.map((filter) => [filter.key, '']),
                    ),
                })
            }
            actions={
                <ExportButton
                    query={{
                        tab: 'tad',
                        search: tad.filters.search,
                        sort: tad.filters.sort,
                        direction: tad.filters.direction,
                        ...Object.fromEntries(
                            TAD_FILTERS.map((filter) => [
                                filter.key,
                                value(filter.key),
                            ]),
                        ),
                    }}
                />
            }
        />
    );
}
