import { router, usePage } from '@inertiajs/react';
import { CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { filterQuery } from '@/components/dashboard-filters';
import { Button } from '@/components/ui/button';
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { accountPages, navigation } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import type { NavItem } from '@/types';

export function MenuSearch() {
    const { url } = usePage();
    const [isOpen, setIsOpen] = useState(false);
    const groups = [...navigation(filterQuery(url)), accountPages()];

    useEffect(() => {
        const toggle = (event: KeyboardEvent) => {
            if (
                event.key.toLowerCase() === 'k' &&
                (event.metaKey || event.ctrlKey)
            ) {
                event.preventDefault();
                setIsOpen((current) => !current);
            }
        };

        document.addEventListener('keydown', toggle);

        return () => document.removeEventListener('keydown', toggle);
    }, []);

    const open = (item: NavItem) => {
        setIsOpen(false);
        router.visit(toUrl(item.href));
    };

    return (
        <>
            <Button
                variant="secondary"
                className="justify-start font-normal text-muted-foreground max-md:size-11 max-md:justify-center max-md:bg-transparent max-md:px-0 md:w-full md:max-w-72 md:min-w-0 md:shrink"
                aria-label="Cari menu"
                onClick={() => setIsOpen(true)}
            >
                <Search />
                <span className="max-md:hidden">Cari menu...</span>
                <kbd className="ml-auto rounded-md bg-card px-1.5 py-0.5 text-xs font-medium max-md:hidden">
                    ⌘K
                </kbd>
            </Button>
            <CommandDialog
                open={isOpen}
                onOpenChange={setIsOpen}
                title="Cari menu"
                description="Ketik nama menu, lalu tekan Enter untuk membukanya."
            >
                <CommandInput placeholder="Cari menu, misalnya import atau logo" />
                <CommandList>
                    <CommandEmpty>
                        Menu tidak ditemukan. Coba kata lain.
                    </CommandEmpty>
                    {groups.map((group) => (
                        <CommandGroup key={group.label} heading={group.label}>
                            {group.items.map((item) => (
                                <CommandItem
                                    key={item.title}
                                    value={item.title}
                                    keywords={item.keywords}
                                    onSelect={() => open(item)}
                                >
                                    {item.icon && <item.icon />}
                                    {item.title}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    ))}
                </CommandList>
                <div className="-mx-2 -mb-2 flex items-center gap-2 border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
                    <kbd className="grid size-6 place-items-center rounded-md bg-card [&_svg]:size-3.5">
                        <CornerDownLeft />
                    </kbd>
                    Buka halaman
                </div>
            </CommandDialog>
        </>
    );
}
