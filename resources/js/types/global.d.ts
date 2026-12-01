import type { Auth } from '@/types/auth';
import type { AppNotification, Site } from '@/types/ui';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            site: Site;
            auth: Auth;
            sidebarOpen: boolean;
            unmappedLobCount: number;
            notifications: AppNotification[];
            [key: string]: unknown;
        };
    }
}
