import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    LogOut,
    Settings,
    ShieldCheck,
    UserRound,
} from 'lucide-react';
import { MenuSearch } from '@/components/menu-search';
import { NotificationSheet } from '@/components/notification-sheet';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserAvatar } from '@/components/user-avatar';
import { logout } from '@/routes';
import { edit as profile } from '@/routes/profile';
import { edit as security } from '@/routes/security';
import { edit as siteSettings } from '@/routes/site-settings';

export function AppTopbar() {
    const { user } = usePage().props.auth;

    return (
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-sidebar px-4 md:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <SidebarTrigger className="-ml-2 size-11" />
                <MenuSearch />
            </div>
            <div className="flex shrink-0 items-center gap-1">
                <NotificationSheet />
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="px-2 font-medium"
                            data-test="user-menu-button"
                            aria-label={`Menu akun ${user.name}`}
                        >
                            <UserAvatar name={user.name} src={user.avatar} />
                            <span className="max-w-40 truncate max-sm:hidden">
                                {user.name}
                            </span>
                            <ChevronDown className="max-sm:hidden" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-60">
                        <DropdownMenuLabel className="flex items-center gap-3 font-normal">
                            <UserAvatar name={user.name} src={user.avatar} />
                            <span className="flex min-w-0 flex-col">
                                <span className="truncate text-sm font-semibold">
                                    {user.name}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {user.email}
                                </span>
                            </span>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem asChild>
                                <Link href={profile()}>
                                    <UserRound /> Profil
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={security()}>
                                    <ShieldCheck /> Keamanan
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={siteSettings()}>
                                    <Settings /> Setting Website
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild variant="destructive">
                            <Link
                                href={logout()}
                                as="button"
                                className="w-full"
                                onClick={() => router.flushAll()}
                                data-test="logout-button"
                            >
                                <LogOut /> Keluar
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
