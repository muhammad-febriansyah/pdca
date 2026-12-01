import { Link, usePage } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { toUrl } from '@/lib/utils';
import type { NavItem } from '@/types';

export function NavMain({ label, items }: { label: string; items: NavItem[] }) {
    const { url } = usePage();
    const { setOpenMobile } = useSidebar();
    const path = url.split('?')[0];

    return (
        <SidebarGroup className="px-4 py-0 group-data-[collapsible=icon]:px-3.5">
            <SidebarGroupLabel className="px-4 text-xs text-muted-foreground">
                {label}
            </SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                            asChild
                            isActive={toUrl(item.href).split('?')[0] === path}
                            tooltip={{ children: item.title }}
                        >
                            <Link
                                href={item.href}
                                prefetch
                                onClick={() => setOpenMobile(false)}
                            >
                                {item.icon && <item.icon />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                        {Boolean(item.badge) && (
                            <SidebarMenuBadge
                                className="top-3 right-3 rounded-full bg-warning-soft text-warning"
                                aria-label={`${item.badge} belum dipetakan`}
                            >
                                {item.badge}
                            </SidebarMenuBadge>
                        )}
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
