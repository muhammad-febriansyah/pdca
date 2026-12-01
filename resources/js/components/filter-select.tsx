import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

const ALL = '__all__';

export function FilterSelect({
    label,
    value,
    options,
    onChange,
}: {
    /** Used as placeholder, for example "Semua status". */
    label: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
}) {
    return (
        <Select
            value={value === '' ? ALL : value}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                size="sm"
                aria-label={label}
                className="max-md:w-full"
            >
                <SelectValue placeholder={label} />
            </SelectTrigger>
            <SelectContent className="max-h-80">
                <SelectGroup>
                    <SelectItem value={ALL}>{label}</SelectItem>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
