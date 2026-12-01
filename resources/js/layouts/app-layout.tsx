import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppTopbar } from '@/components/app-topbar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

export default function AppLayout({ children }: { children: ReactNode }) {
    const { sidebarOpen, site } = usePage().props;

    return (
        <SidebarProvider defaultOpen={sidebarOpen}>
            <AppSidebar />
            <SidebarInset className="min-w-0">
                <AppTopbar />
                <div className="flex min-w-0 flex-1 flex-col gap-5 px-4 pt-5 pb-8 md:px-8">
                    {children}
                    {site.footer && (
                        <footer className="mt-auto pt-4 text-center text-xs text-muted-foreground">
                            {site.footer}
                        </footer>
                    )}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
