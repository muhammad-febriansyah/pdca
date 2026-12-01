import { Deferred, router } from '@inertiajs/react';
import { ChartLine } from 'lucide-react';
import { TrendChart } from '@/components/charts';
import { DashboardFilters } from '@/components/dashboard-filters';
import { EmptyState } from '@/components/empty-state';
import { MissingDataAlert } from '@/components/missing-data-alert';
import { NoDataCard } from '@/components/no-data-card';
import { PageHeader } from '@/components/page-header';
import { ReportSkeleton } from '@/components/report-skeleton';
import { SectionCard } from '@/components/section-card';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { dashboard, trends } from '@/routes';
import type { Filter, Trend, YearSeries } from '@/types/dashboard';

type Props = {
    filter: Filter;
    hasData: boolean;
    lobs: { id: number; name: string }[];
    lob: number | null;
    report?: Trend;
};

const CHARTS = [
    {
        key: 'revenue',
        title: 'Revenue',
        description: 'Rp miliar',
        unit: 'billion',
    },
    {
        key: 'grossMargin',
        title: 'Gross Margin',
        description: 'Rp miliar',
        unit: 'billion',
    },
    {
        key: 'tad',
        title: 'TAD',
        description: 'Orang, posisi akhir bulan',
        unit: 'people',
    },
    {
        key: 'cost',
        title: 'Cost',
        description: 'Opex dibagi Revenue, %',
        unit: 'percent',
    },
] as const;

const hasValues = (series: YearSeries[]) =>
    series.some((item) => item.values.some((value) => value !== null));

export default function Trends({ filter, hasData, lobs, lob, report }: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[{ title: 'Dashboard', href: dashboard() }]}
                title="Tren Kinerja"
                description="Perkembangan bulanan antar tahun, perusahaan atau per LOB."
                actions={
                    <DashboardFilters
                        filter={filter}
                        params={{ lob: lob ?? undefined }}
                    />
                }
            />
            <MissingDataAlert filter={filter} />
            {hasData ? (
                <>
                    <Card>
                        <CardContent>
                            <Tabs
                                value={String(lob ?? '')}
                                onValueChange={(value) =>
                                    router.get(
                                        trends.url(),
                                        {
                                            years: filter.years.join(','),
                                            month: filter.month,
                                            ...(value === ''
                                                ? {}
                                                : { lob: value }),
                                        },
                                        {
                                            only: ['lob', 'report'],
                                            preserveState: true,
                                            preserveScroll: true,
                                            replace: true,
                                        },
                                    )
                                }
                            >
                                <TabsList aria-label="LOB">
                                    <TabsTrigger value="">
                                        Corporate
                                    </TabsTrigger>
                                    {lobs.map((item) => (
                                        <TabsTrigger
                                            key={item.id}
                                            value={String(item.id)}
                                        >
                                            {item.name}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                        </CardContent>
                    </Card>
                    <Deferred
                        data="report"
                        fallback={<ReportSkeleton tiles={0} panels={4} />}
                    >
                        {report ? (
                            <div className="grid gap-5 xl:grid-cols-2">
                                {CHARTS.map((chart) => (
                                    <SectionCard
                                        key={chart.key}
                                        title={chart.title}
                                        description={chart.description}
                                    >
                                        {hasValues(report[chart.key]) ? (
                                            <TrendChart
                                                series={report[chart.key]}
                                                filter={filter}
                                                unit={chart.unit}
                                                label={`Tren ${chart.title}`}
                                                height={260}
                                            />
                                        ) : (
                                            <EmptyState
                                                icon={ChartLine}
                                                title="Belum tersedia"
                                                description="Data untuk LOB ini belum ada di Excel."
                                            />
                                        )}
                                    </SectionCard>
                                ))}
                            </div>
                        ) : (
                            <ReportSkeleton tiles={0} panels={4} />
                        )}
                    </Deferred>
                </>
            ) : (
                <NoDataCard />
            )}
        </>
    );
}
