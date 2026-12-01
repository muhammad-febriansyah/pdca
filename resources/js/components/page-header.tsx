import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import type { BreadcrumbItem } from '@/types';

type Props = {
    /** Parents of this page; the page itself is added from the title. */
    breadcrumbs: BreadcrumbItem[];
    title: string;
    description: string;
    actions?: ReactNode;
};

export function PageHeader({
    breadcrumbs,
    title,
    description,
    actions,
}: Props) {
    return (
        <>
            <Head title={title} />
            <Card>
                <CardContent className="flex flex-col gap-3">
                    <Breadcrumbs
                        breadcrumbs={[...breadcrumbs, { title, href: '#' }]}
                    />
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div className="flex min-w-0 flex-col">
                            <h1 className="text-[28px] leading-[42px] font-bold">
                                {title}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {actions && (
                            <div className="flex flex-wrap items-center gap-3 max-md:[&>button]:w-full">
                                {actions}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </>
    );
}
