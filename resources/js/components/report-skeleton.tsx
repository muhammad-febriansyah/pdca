import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function ReportSkeleton({
    tiles = 4,
    panels = 2,
}: {
    tiles?: number;
    panels?: number;
}) {
    return (
        <div
            aria-busy="true"
            aria-label="Memuat data"
            className="flex flex-col gap-5"
        >
            {tiles > 0 && (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: tiles }, (_, index) => (
                        <Skeleton
                            key={index}
                            className="h-44 rounded-2xl bg-card"
                        />
                    ))}
                </div>
            )}
            <div className="grid gap-5 xl:grid-cols-2">
                {Array.from({ length: panels }, (_, index) => (
                    <Card key={index}>
                        <CardContent className="flex flex-col gap-4">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-64" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
    return (
        <div
            aria-busy="true"
            aria-label="Memuat data"
            className="flex flex-col gap-3"
        >
            <div className="flex gap-3">
                <Skeleton className="h-9 w-72 rounded-full" />
                <Skeleton className="h-9 w-32 rounded-full" />
            </div>
            <Skeleton className="h-10" />
            {Array.from({ length: rows }, (_, index) => (
                <Skeleton key={index} className="h-11" />
            ))}
        </div>
    );
}
