import { Deferred } from '@inertiajs/react';
import { AchievementBar } from '@/components/achievement-bar';
import { ChangeBadge } from '@/components/change-badge';
import { DashboardFilters } from '@/components/dashboard-filters';
import { MissingDataAlert } from '@/components/missing-data-alert';
import { NoDataCard } from '@/components/no-data-card';
import { PageHeader } from '@/components/page-header';
import { ReportSkeleton } from '@/components/report-skeleton';
import { SectionCard } from '@/components/section-card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { fillColor } from '@/lib/chart-colors';
import { formatMoney, formatNumber, MONTHS } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { Filter } from '@/types/dashboard';

type Money = {
    values: (number | null)[];
    change: number | null;
    achievement: number | null;
};
type Figures = {
    revenue: Money;
    grossMargin: Money;
    tad: { values: (number | null)[]; change: number | null };
};
type Report = {
    rows: (Figures & { id: number; name: string; color: string })[];
    total: Figures;
};
type Props = { filter: Filter; hasData: boolean; report?: Report };

export default function LobPerformance({ filter, hasData, report }: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[{ title: 'Dashboard', href: dashboard() }]}
                title="Kinerja LOB"
                description="Perbandingan kinerja dan pencapaian setiap LOB."
                actions={<DashboardFilters filter={filter} />}
            />
            <MissingDataAlert filter={filter} />
            {hasData ? (
                <Deferred
                    data="report"
                    fallback={<ReportSkeleton tiles={0} panels={1} />}
                >
                    {report ? (
                        <LobTable filter={filter} report={report} />
                    ) : (
                        <ReportSkeleton tiles={0} panels={1} />
                    )}
                </Deferred>
            ) : (
                <NoDataCard />
            )}
        </>
    );
}

function LobTable({ filter, report }: { filter: Filter; report: Report }) {
    const isComparing = filter.years.length > 1;
    const span = filter.years.length + (isComparing ? 1 : 0);
    const month = MONTHS[filter.month - 1];

    const cells = (figures: Figures) => (
        <>
            {(['revenue', 'grossMargin', 'tad'] as const).map((metric) => (
                <MetricCells
                    key={metric}
                    values={figures[metric].values.map((value) =>
                        metric === 'tad'
                            ? formatNumber(value)
                            : formatMoney(value),
                    )}
                    change={figures[metric].change}
                    isComparing={isComparing}
                />
            ))}
            <TableCell>
                <AchievementBar value={figures.revenue.achievement} />
            </TableCell>
            <TableCell>
                <AchievementBar value={figures.grossMargin.achievement} />
            </TableCell>
        </>
    );

    return (
        <SectionCard
            title="Kinerja semua LOB"
            description={`Angka YTD s.d. ${month}. TAD adalah posisi bulan ${month}.`}
        >
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead rowSpan={2} className="w-14 text-center">
                            No
                        </TableHead>
                        <TableHead rowSpan={2}>LOB</TableHead>
                        {['Revenue', 'Gross Margin', 'TAD'].map((name) => (
                            <TableHead
                                key={name}
                                colSpan={span}
                                className="text-center"
                            >
                                {name}
                            </TableHead>
                        ))}
                        <TableHead colSpan={2} className="text-center">
                            Pencapaian {filter.years[filter.years.length - 1]}
                        </TableHead>
                    </TableRow>
                    <TableRow className="[&_th]:rounded-none!">
                        {['revenue', 'grossMargin', 'tad'].map((metric) => (
                            <HeaderCells
                                key={metric}
                                filter={filter}
                                isComparing={isComparing}
                            />
                        ))}
                        <TableHead>Revenue</TableHead>
                        <TableHead>Gross Margin</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {report.rows.map((row, index) => (
                        <TableRow key={row.id}>
                            <TableCell className="text-center text-muted-foreground">
                                {index + 1}
                            </TableCell>
                            <TableCell className="font-semibold">
                                <span className="flex items-center gap-2">
                                    <span
                                        className="size-2.5 shrink-0 rounded-[3px]"
                                        style={{
                                            background: fillColor(row.color),
                                        }}
                                    />
                                    {row.name}
                                </span>
                            </TableCell>
                            {cells(row)}
                        </TableRow>
                    ))}
                    <TableRow className={cn('bg-muted font-bold')}>
                        <TableCell />
                        <TableCell>Total LOB</TableCell>
                        {cells(report.total)}
                    </TableRow>
                </TableBody>
            </Table>
        </SectionCard>
    );
}

function HeaderCells({
    filter,
    isComparing,
}: {
    filter: Filter;
    isComparing: boolean;
}) {
    return (
        <>
            {filter.years.map((year) => (
                <TableHead key={year} className="text-right">
                    {year}
                </TableHead>
            ))}
            {isComparing && <TableHead>Perubahan</TableHead>}
        </>
    );
}

function MetricCells({
    values,
    change,
    isComparing,
}: {
    values: string[];
    change: number | null;
    isComparing: boolean;
}) {
    return (
        <>
            {values.map((value, index) => (
                <TableCell key={index} className="text-right">
                    {value}
                </TableCell>
            ))}
            {isComparing && (
                <TableCell>
                    <ChangeBadge value={change} />
                </TableCell>
            )}
        </>
    );
}
