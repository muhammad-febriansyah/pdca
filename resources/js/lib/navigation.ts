import {
    BarChart3,
    Database,
    House,
    Link2,
    Settings,
    ShieldCheck,
    TrendingUp,
    Upload,
    UserRound,
    Users,
} from 'lucide-react';
import { dashboard, lobPerformance, trends } from '@/routes';
import { index as details } from '@/routes/details';
import { index as imports } from '@/routes/imports';
import { index as lobMappings } from '@/routes/lob-mappings';
import { edit as profile } from '@/routes/profile';
import { edit as security } from '@/routes/security';
import { edit as siteSettings } from '@/routes/site-settings';
import { index as users } from '@/routes/users';
import type { NavItem } from '@/types';

export type NavGroup = {
    label: string;
    items: (NavItem & { keywords: string[] })[];
};

/** The one list of pages, used by both the sidebar and the menu search. */
export function navigation(query: Record<string, string>): NavGroup[] {
    return [
        {
            label: 'Dashboard',
            items: [
                {
                    title: 'Executive Dashboard',
                    href: dashboard({ query }),
                    icon: House,
                    keywords: [
                        'beranda',
                        'home',
                        'kpi',
                        'revenue',
                        'ringkasan',
                    ],
                },
                {
                    title: 'Kinerja LOB',
                    href: lobPerformance({ query }),
                    icon: BarChart3,
                    keywords: ['perbandingan', 'pencapaian'],
                },
                {
                    title: 'Tren Kinerja',
                    href: trends({ query }),
                    icon: TrendingUp,
                    keywords: ['grafik', 'chart', 'bulanan'],
                },
                {
                    title: 'Detail Data',
                    href: details(),
                    icon: Database,
                    keywords: [
                        'master finance',
                        'tad',
                        'simid',
                        'csv',
                        'export',
                    ],
                },
            ],
        },
        {
            label: 'Data',
            items: [
                {
                    title: 'Import Data',
                    href: imports(),
                    icon: Upload,
                    keywords: ['upload', 'excel', 'xlsx', 'riwayat'],
                },
                {
                    title: 'Mapping LOB',
                    href: lobMappings(),
                    icon: Link2,
                    keywords: ['lob new', 'daftar lob'],
                },
            ],
        },
        {
            label: 'Pengaturan',
            items: [
                {
                    title: 'User Management',
                    href: users(),
                    icon: Users,
                    keywords: ['akun', 'pengguna', 'nonaktif', 'tambah user'],
                },
                {
                    title: 'Setting Website',
                    href: siteSettings(),
                    icon: Settings,
                    keywords: ['logo', 'favicon', 'nama web', 'footer'],
                },
            ],
        },
    ];
}

export function accountPages(): NavGroup {
    return {
        label: 'Akun',
        items: [
            {
                title: 'Profil',
                href: profile(),
                icon: UserRound,
                keywords: ['avatar', 'foto', 'phone', 'alamat'],
            },
            {
                title: 'Keamanan',
                href: security(),
                icon: ShieldCheck,
                keywords: ['password', '2fa', 'passkey'],
            },
        ],
    };
}
