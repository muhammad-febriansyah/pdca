import { Deferred } from '@inertiajs/react';
import { BarChart3, Lightbulb, TrendingUp, Users, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { AchievementBar } from '@/components/achievement-bar';
import { ChangeBadge } from '@/components/change-badge';
import { TrendChart } from '@/components/charts';
import { ContributionChart } from '@/components/contribution-chart';
import type { Contribution } from '@/components/contribution-chart';
import { DashboardFilters } from '@/components/dashboard-filters';
import { MissingDataAlert } from '@/components/missing-data-alert';
import { NoDataCard } from '@/components/no-data-card';
import { PageHeader } from '@/components/page-header';
import { ReportSkeleton } from '@/components/report-skeleton';
import { SectionCard } from '@/components/section-card';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fillColor } from '@/lib/chart-colors';
import { formatMoney, formatNumber, formatPercent, MONTHS } from '@/lib/format';
import { dashboard } from '@/routes';
import type { Filter, Kpi, Trend } from '@/types/dashboard';

type Report = {
    kpis: Kpi[];
    trend: Trend;
    lobs: {
        id: number;
        name: string;
        color: string;
        revenue: number | null;
        grossMargin: number | null;
        tad: number | null;
    }[];
    contribution: {
        total: number | null;
        items: Contribution[];
    };
};

type Props = { filter: Filter; hasData: boolean; report?: Report };

const ICONS: Record<Kpi['key'], LucideIcon> = {
    revenue: Wallet,
    grossMargin: BarChart3,
    tad: Users,
    cost: TrendingUp,
};

const METRICS = {
    revenue: {
        label: 'Revenue',
        description: 'Dalam Rp miliar',
    },
    grossMargin: {
        label: 'Gross Margin',
        description: 'Dalam Rp miliar',
    },
    tad: {
        label: 'TAD',
        description: 'Orang, posisi akhir bulan',
    },
    cost: {
        label: 'Cost',
        description: 'Opex dibagi Revenue, %',
    },
} as const;

function formatKpi(kpi: Kpi, value: number | null): string {
    switch (kpi.key) {
        case 'tad':
            return formatNumber(value);
        case 'cost':
            return formatPercent(value, 2);
        default:
            return formatMoney(value);
    }
}

export default function Dashboard({ filter, hasData, report }: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[{ title: 'Dashboard', href: dashboard() }]}
                title="Executive Dashboard"
                description="Ringkasan Revenue, Gross Margin, TAD, dan Cost perusahaan."
                actions={<DashboardFilters filter={filter} />}
            />
            <MissingDataAlert filter={filter} />
            {hasData ? (
                <Deferred data="report" fallback={<ReportSkeleton />}>
                    {report ? (
                        <DashboardReport filter={filter} report={report} />
                    ) : (
                        <ReportSkeleton />
                    )}
                </Deferred>
            ) : (
                <NoDataCard />
            )}
        </>
    );
}

function DashboardReport({
    filter,
    report,
}: {
    filter: Filter;
    report: Report;
}) {
    const [metric, setMetric] = useState<keyof typeof METRICS>('revenue');
    const year = filter.years[filter.years.length - 1];
    const period = `${year}, s.d. ${MONTHS[filter.month - 1]}`;
    const kpi = (key: Kpi['key']) =>
        report.kpis.find((item) => item.key === key)!;

    return (
        <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {report.kpis.map((item) => {
                    const Icon = ICONS[item.key];

                    return (
                        <Card key={item.key}>
                            <CardContent className="flex h-full flex-col items-start gap-2">
                                <div className="flex items-center gap-2.5 text-sm font-semibold">
                                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary [&_svg]:size-4.5">
                                        <Icon />
                                    </span>
                                    {item.name}
                                </div>
                                <p className="text-[28px] leading-9 font-bold whitespace-nowrap">
                                    {formatKpi(item, item.value)}
                                </p>
                                {filter.years.length > 1 && (
                                    <ChangeBadge
                                        value={item.change}
                                        lowerIsBetter={item.lowerIsBetter}
                                        unit={
                                            item.key === 'cost'
                                                ? 'point'
                                                : 'percent'
                                        }
                                    />
                                )}
                                <p className="text-xs text-muted-foreground">
                                    {item.history.length > 0
                                        ? item.history
                                              .map(
                                                  (past) =>
                                                      `${past.year}: ${formatKpi(item, past.value)}`,
                                              )
                                              .join(' · ')
                                        : `Tahun ${year}`}
                                </p>
                                <div className="mt-auto w-full pt-2">
                                    {item.achievement === null ? (
                                        <p className="text-xs text-muted-foreground">
                                            {item.key === 'tad'
                                                ? 'Target TAD tidak ada di Excel'
                                                : 'Belum ada target'}
                                        </p>
                                    ) : (
                                        <AchievementBar
                                            detail
                                            value={item.achievement}
                                            lowerIsBetter={item.lowerIsBetter}
                                        />
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
                <SectionCard
                    title="Tren bulanan"
                    description={METRICS[metric].description}
                    action={
                        <Tabs
                            value={metric}
                            onValueChange={(value) =>
                                setMetric(value as keyof typeof METRICS)
                            }
                        >
                            <TabsList aria-label="Indikator">
                                {Object.entries(METRICS).map(([key, item]) => (
                                    <TabsTrigger key={key} value={key}>
                                        {item.label}
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        </Tabs>
                    }
                >
                    <TrendChart
                        trend={report.trend}
                        metric={metric}
                        filter={filter}
                        label={`Tren bulanan ${METRICS[metric].label}`}
                    />
                </SectionCard>

                <SectionCard
                    title="Pencapaian vs target"
                    description={`${period}. Garis tegak = target.`}
                >
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Indikator</TableHead>
                                <TableHead className="text-right">
                                    Realisasi
                                </TableHead>
                                <TableHead className="text-right">
                                    Target
                                </TableHead>
                                <TableHead>Pencapaian</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {report.kpis.map((item) => (
                                <TableRow key={item.key}>
                                    <TableCell className="px-2 font-semibold">
                                        {item.name}
                                    </TableCell>
                                    <TableCell className="px-2 text-right">
                                        {formatKpi(item, item.value)}
                                    </TableCell>
                                    <TableCell className="px-2 text-right">
                                        {formatKpi(item, item.target)}
                                    </TableCell>
                                    <TableCell className="px-2">
                                        <AchievementBar
                                            value={item.achievement}
                                            lowerIsBetter={item.lowerIsBetter}
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </SectionCard>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
                <SectionCard title="Kinerja LOB" description={period}>
                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                        {report.lobs.map((lob) => (
                            <div
                                key={lob.id}
                                className="flex flex-col gap-1.5 rounded-lg bg-muted p-3.5"
                            >
                                <h3 className="flex items-center gap-2 text-sm font-semibold">
                                    <span
                                        className="size-2.5 shrink-0 rounded-[3px]"
                                        style={{
                                            background: fillColor(lob.color),
                                        }}
                                    />
                                    {lob.name}
                                </h3>
                                {lob.revenue === null &&
                                lob.grossMargin === null &&
                                lob.tad === null ? (
                                    <p className="text-xs text-muted-foreground">
                                        Belum tersedia
                                    </p>
                                ) : (
                                    <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs [&_dd]:text-right [&_dd]:font-semibold [&_dt]:text-muted-foreground">
                                        <dt>Revenue</dt>
                                        <dd>{formatMoney(lob.revenue)}</dd>
                                        <dt>GM</dt>
                                        <dd>{formatMoney(lob.grossMargin)}</dd>
                                        <dt>TAD</dt>
                                        <dd>{formatNumber(lob.tad)}</dd>
                                    </dl>
                                )}
                            </div>
                        ))}
                    </div>
                </SectionCard>

                <SectionCard
                    title="Kontribusi Revenue"
                    description={`Dari total Revenue perusahaan ${formatMoney(report.contribution.total)}`}
                >
                    <ContributionChart items={report.contribution.items} />
                </SectionCard>
            </div>

            <Card>
                <CardContent className="flex items-start gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary [&_svg]:size-5">
                        <Lightbulb />
                    </span>
                    <div className="flex min-w-0 flex-col">
                        <h2 className="text-base font-bold">Insight utama</h2>
                        <p className="text-sm">
                            Sampai {MONTHS[filter.month - 1]} {year}, Revenue{' '}
                            {formatMoney(kpi('revenue').value)} atau{' '}
                            <strong>
                                {formatPercent(kpi('revenue').achievement)}
                            </strong>{' '}
                            dari target, dan Gross Margin{' '}
                            {formatMoney(kpi('grossMargin').value)} atau{' '}
                            <strong>
                                {formatPercent(kpi('grossMargin').achievement)}
                            </strong>{' '}
                            dari target. Cost{' '}
                            {formatPercent(kpi('cost').value, 2)}, target{' '}
                            {formatPercent(kpi('cost').target, 2)}.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </>
    );
}
