import type { ReactNode } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function SectionCard({
    title,
    description,
    action,
    className,
    children,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Card className={cn('min-w-0', className)}>
            <CardHeader className="flex flex-wrap items-start justify-between gap-3 sm:flex-row">
                <div className="flex min-w-0 flex-col">
                    <CardTitle className="text-lg leading-7 font-bold">
                        <h2>{title}</h2>
                    </CardTitle>
                    {description && (
                        <CardDescription>{description}</CardDescription>
                    )}
                </div>
                {action && <div className="max-w-full min-w-0">{action}</div>}
            </CardHeader>
            <CardContent className="min-w-0">{children}</CardContent>
        </Card>
    );
}
