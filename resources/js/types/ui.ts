import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
};

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
};

export type Site = {
    name: string;
    title: string;
    logo: string;
    favicon: string;
    footer: string | null;
};

export type AppNotification = {
    id: string;
    type: 'success' | 'warning' | 'error' | 'info';
    title: string;
    description: string;
    url: string;
    at: string | null;
};
