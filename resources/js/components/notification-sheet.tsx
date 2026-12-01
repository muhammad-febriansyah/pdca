import { Link, usePage } from '@inertiajs/react';
import { formatDistanceToNow } from 'date-fns';
import { id as indonesian } from 'date-fns/locale';
import {
    Bell,
    BellOff,
    CircleAlert,
    CircleCheck,
    Info,
    TriangleAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { AppNotification } from '@/types/ui';

const STYLES: Record<
    AppNotification['type'],
    { icon: LucideIcon; className: string }
> = {
    success: { icon: CircleCheck, className: 'bg-success-soft text-success' },
    warning: { icon: TriangleAlert, className: 'bg-warning-soft text-warning' },
    error: { icon: CircleAlert, className: 'bg-danger-soft text-danger' },
    info: { icon: Info, className: 'bg-accent text-primary' },
};

const SEEN_EVENT = 'notifications-seen';

function subscribe(onChange: () => void) {
    window.addEventListener(SEEN_EVENT, onChange);
    window.addEventListener('storage', onChange);

    return () => {
        window.removeEventListener(SEEN_EVENT, onChange);
        window.removeEventListener('storage', onChange);
    };
}

/** Which notifications were read is remembered per user, in this browser. */
function useSeen(userId: number): [string[], (ids: string[]) => void] {
    const key = `notifications.seen.${userId}`;
    const stored = useSyncExternalStore(
        subscribe,
        () => localStorage.getItem(key) ?? '',
        () => null,
    );

    const save = (ids: string[]) => {
        localStorage.setItem(key, ids.join('|'));
        window.dispatchEvent(new Event(SEEN_EVENT));
    };

    return [stored === null ? ['*'] : stored.split('|'), save];
}

export function NotificationSheet() {
    const { notifications, auth } = usePage().props;
    const [seen, save] = useSeen(auth.user.id);
    const [isOpen, setIsOpen] = useState(false);
    const [fresh, setFresh] = useState<string[]>([]);
    const unread =
        seen[0] === '*'
            ? []
            : notifications.filter((item) => !seen.includes(item.id));

    const toggle = (open: boolean) => {
        setIsOpen(open);

        if (open) {
            setFresh(unread.map((item) => item.id));
            save(notifications.map((item) => item.id));
        }
    };

    return (
        <Sheet open={isOpen} onOpenChange={toggle}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative"
                    aria-label={
                        unread.length > 0
                            ? `Notifikasi, ${unread.length} belum dibaca`
                            : 'Notifikasi'
                    }
                >
                    <Bell className="size-5" />
                    {unread.length > 0 && (
                        <span className="absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[10px] leading-none font-semibold text-primary-foreground">
                            {unread.length > 9 ? '9+' : unread.length}
                        </span>
                    )}
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full gap-0 sm:max-w-md">
                <SheetHeader className="border-b p-5 pr-14">
                    <SheetTitle className="text-lg font-bold">
                        Notifikasi
                    </SheetTitle>
                    <SheetDescription>
                        Kabar import data dan mapping LOB.
                    </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto overscroll-contain p-3">
                    {notifications.length === 0 ? (
                        <EmptyState
                            icon={BellOff}
                            title="Belum ada notifikasi"
                            description="Hasil import dan LOB yang belum dipetakan akan muncul di sini."
                        />
                    ) : (
                        <ul className="flex flex-col gap-1">
                            {notifications.map((item) => {
                                const { icon: Icon, className } =
                                    STYLES[item.type];
                                const isFresh = fresh.includes(item.id);

                                return (
                                    <li key={item.id}>
                                        <Link
                                            href={item.url}
                                            onClick={() => setIsOpen(false)}
                                            className={cn(
                                                'flex items-start gap-3 rounded-2xl p-3 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                                                isFresh && 'bg-background',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5',
                                                    className,
                                                )}
                                            >
                                                <Icon />
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                <span className="text-sm font-semibold">
                                                    {item.title}
                                                </span>
                                                <span className="line-clamp-2 text-xs break-words text-muted-foreground">
                                                    {item.description}
                                                </span>
                                                {item.at && (
                                                    <time
                                                        dateTime={item.at}
                                                        className="text-xs text-muted-foreground"
                                                    >
                                                        {formatDistanceToNow(
                                                            new Date(item.at),
                                                            {
                                                                addSuffix: true,
                                                                locale: indonesian,
                                                            },
                                                        )}
                                                    </time>
                                                )}
                                            </span>
                                            {isFresh && (
                                                <span
                                                    className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                                                    aria-label="Baru"
                                                />
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
