import { Link, usePage } from '@inertiajs/react';
import { filterQuery } from '@/components/dashboard-filters';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
} from '@/components/ui/sidebar';
import { navigation } from '@/lib/navigation';
import { dashboard } from '@/routes';

export function AppSidebar() {
    const { url, props } = usePage();
    const query = filterQuery(url);

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="px-5 pt-5 pb-2 group-data-[collapsible=icon]:px-3">
                <Link
                    href={dashboard({ query })}
                    className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <img
                        src={props.site.logo}
                        alt={props.site.name}
                        className="max-h-10 max-w-37.5 object-contain group-data-[collapsible=icon]:hidden"
                    />
                    <img
                        src={props.site.favicon}
                        alt={props.site.name}
                        className="mx-auto hidden size-9 object-contain group-data-[collapsible=icon]:block"
                    />
                </Link>
            </SidebarHeader>
            <SidebarContent className="gap-4 py-2">
                {navigation(query).map((group) => (
                    <NavMain
                        key={group.label}
                        label={group.label}
                        items={group.items.map((item) =>
                            item.title === 'Mapping LOB'
                                ? { ...item, badge: props.unmappedLobCount }
                                : item,
                        )}
                    />
                ))}
            </SidebarContent>
        </Sidebar>
    );
}
