import {
    endOfMonth,
    format,
    parse,
    startOfMonth,
    startOfYear,
    subDays,
} from 'date-fns';
import { id } from 'date-fns/locale';
import { CalendarDays, CalendarRange, X } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useIsMobile } from '@/hooks/use-mobile';

const toValue = (date: Date) => format(date, 'yyyy-MM-dd');
const toDate = (value: string) =>
    value === '' ? undefined : parse(value, 'yyyy-MM-dd', new Date());

export function formatRange(from: string, to: string): string {
    const show = (value: string) => {
        const date = toDate(value);

        return date ? format(date, 'd MMM yyyy', { locale: id }) : '…';
    };

    return `${show(from)} – ${show(to)}`;
}

const presets = (): { label: string; from: Date; to: Date }[] => {
    const today = new Date();

    return [
        { label: 'Hari ini', from: today, to: today },
        { label: '7 hari terakhir', from: subDays(today, 6), to: today },
        { label: '30 hari terakhir', from: subDays(today, 29), to: today },
        {
            label: 'Bulan ini',
            from: startOfMonth(today),
            to: endOfMonth(today),
        },
        { label: 'Tahun ini', from: startOfYear(today), to: today },
    ];
};

export function DateRangePicker({
    from,
    to,
    onChange,
    placeholder = 'Pilih rentang tanggal',
}: {
    from: string;
    to: string;
    onChange: (from: string, to: string) => void;
    placeholder?: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [draft, setDraft] = useState<DateRange | undefined>();
    const isMobile = useIsMobile();
    const isSet = from !== '' || to !== '';

    const apply = (start: Date, end: Date) => {
        onChange(toValue(start), toValue(end));
        setIsOpen(false);
    };

    return (
        <div className="flex items-center max-md:w-full">
            <Popover
                open={isOpen}
                onOpenChange={(open) => {
                    setIsOpen(open);
                    setDraft(
                        open && isSet
                            ? { from: toDate(from), to: toDate(to) }
                            : undefined,
                    );
                }}
            >
                <PopoverTrigger asChild>
                    <Button
                        variant="secondary"
                        size="sm"
                        className="max-md:flex-1"
                    >
                        <CalendarDays />
                        {isSet ? formatRange(from, to) : placeholder}
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    className="flex w-auto max-w-[calc(100vw-2rem)] flex-col gap-3 p-3 md:flex-row"
                >
                    <div className="flex flex-wrap gap-1 md:w-36 md:flex-col">
                        {presets().map((preset) => (
                            <Button
                                key={preset.label}
                                variant="ghost"
                                size="sm"
                                className="justify-start"
                                onClick={() => apply(preset.from, preset.to)}
                            >
                                <CalendarRange />
                                {preset.label}
                            </Button>
                        ))}
                    </div>
                    <Calendar
                        mode="range"
                        locale={id}
                        numberOfMonths={isMobile ? 1 : 2}
                        defaultMonth={toDate(from)}
                        selected={draft}
                        onSelect={(range, day) => {
                            if (
                                draft?.from &&
                                !draft.to &&
                                range?.from &&
                                range.to
                            ) {
                                apply(range.from, range.to);
                            } else {
                                setDraft({ from: day, to: undefined });
                            }
                        }}
                        className="p-0"
                    />
                </PopoverContent>
            </Popover>
            {isSet && (
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    aria-label="Hapus rentang tanggal"
                    onClick={() => onChange('', '')}
                >
                    <X />
                </Button>
            )}
        </div>
    );
}
