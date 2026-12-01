import { createInertiaApp, router } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import type { Site } from '@/types/ui';

void createInertiaApp({
    title: (title, page) => {
        const { name } = page.props.site as Site;

        return title ? `${title} - ${name}` : name;
    },
    layout: (name) => {
        switch (true) {
            case name.startsWith('auth/'):
                return AuthLayout;
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: 'var(--primary)',
    },
});

// Smooth scrolling is for in-page jumps only, never for the scroll reset of a visit.
if (typeof document !== 'undefined') {
    router.on('start', () => {
        document.documentElement.dataset.navigating = '';
    });

    router.on('finish', () => {
        requestAnimationFrame(() => {
            delete document.documentElement.dataset.navigating;
        });
    });
}
