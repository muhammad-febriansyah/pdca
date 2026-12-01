import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AuthIllustration from '@/components/auth-illustration';
import { Card, CardContent } from '@/components/ui/card';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: ReactNode;
}) {
    const { site } = usePage().props;

    return (
        <div className="grid min-h-svh lg:grid-cols-2 lg:gap-5 lg:p-5">
            <main className="flex items-start justify-center p-4 md:items-center md:p-7">
                <Card className="w-full max-w-120 md:py-9">
                    <CardContent className="flex flex-col gap-6 md:px-9">
                        <img
                            src={site.logo}
                            alt={site.name}
                            className="h-auto max-h-12 w-auto max-w-37.5 self-start object-contain"
                        />
                        <div className="flex flex-col gap-1">
                            <h1 className="text-[28px] leading-[42px] font-bold">
                                {title}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </CardContent>
                </Card>
            </main>
            <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden rounded-[30px] bg-primary p-10 text-primary-foreground lg:flex xl:p-14">
                <i
                    aria-hidden="true"
                    className="brand-rings absolute -right-105 -bottom-115 w-250 [--rings:var(--primary-ring)]"
                />
                <div className="relative flex flex-col gap-3">
                    <h2 className="max-w-[15ch] text-3xl leading-tight font-bold text-balance xl:text-[40px] xl:leading-[52px]">
                        Kinerja setiap LOB dalam satu layar
                    </h2>
                    <p className="max-w-[40ch] text-base leading-relaxed">
                        Revenue, Gross Margin, TAD, dan Cost dari data Excel
                        terbaru.
                    </p>
                </div>
                <AuthIllustration />
            </aside>
        </div>
    );
}
