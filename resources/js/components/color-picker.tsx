import { Check, Pipette, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { fillColor, isSimilarColor } from '@/lib/chart-colors';
import { cn } from '@/lib/utils';

const PALETTE = Array.from({ length: 8 }, (_, number) => `chart-${number + 1}`);

export function ColorPicker({
    id,
    value,
    onChange,
    others,
    disabled,
    invalid,
}: {
    id: string;
    value: string;
    onChange: (color: string) => void;
    /** What already has a color, to warn about one that looks the same. */
    others: { name: string; color: string }[];
    disabled?: boolean;
    invalid?: boolean;
}) {
    const isCustom = !PALETTE.includes(value);
    const [custom, setCustom] = useState(isCustom ? value : '#0f766e');
    const isValid = /^#[0-9a-f]{6}$/i.test(custom);
    const similar = others.find((other) => isSimilarColor(other.color, value));

    const choose = (color: string) => {
        setCustom(color);
        onChange(color.toLowerCase());
    };

    return (
        <div className="flex flex-col gap-3">
            <div
                role="radiogroup"
                id={id}
                aria-label="Warna"
                className="flex flex-wrap gap-2.5"
            >
                {PALETTE.map((color, number) => (
                    <button
                        key={color}
                        type="button"
                        role="radio"
                        aria-checked={value === color}
                        aria-label={`Warna ${number + 1}`}
                        disabled={disabled}
                        onClick={() => onChange(color)}
                        className={cn(
                            'grid size-9 cursor-pointer place-items-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:size-4.5',
                            value === color &&
                                'ring-2 ring-foreground ring-offset-2',
                        )}
                        style={{ background: fillColor(color) }}
                    >
                        {value === color && <Check strokeWidth={3} />}
                    </button>
                ))}
                <button
                    type="button"
                    role="radio"
                    aria-checked={isCustom}
                    disabled={disabled}
                    onClick={() => choose(custom)}
                    className={cn(
                        'flex h-9 cursor-pointer items-center gap-2 rounded-full bg-secondary px-3.5 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:size-4',
                        isCustom && 'ring-2 ring-foreground ring-offset-2',
                    )}
                >
                    {isCustom ? <Check strokeWidth={3} /> : <Pipette />}
                    Custom
                </button>
            </div>
            {isCustom && (
                <div className="flex items-center gap-3">
                    <label
                        className="relative size-11 shrink-0 cursor-pointer rounded-xl border focus-within:ring-2 focus-within:ring-ring"
                        style={{
                            background: isValid ? custom : 'transparent',
                        }}
                    >
                        <span className="sr-only">Pilih warna custom</span>
                        <input
                            type="color"
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                            value={isValid ? custom : '#000000'}
                            disabled={disabled}
                            onChange={(event) => choose(event.target.value)}
                        />
                    </label>
                    <Input
                        aria-label="Kode warna"
                        placeholder="Contoh: #0F766E"
                        className="max-w-44 uppercase placeholder:normal-case"
                        maxLength={7}
                        value={custom}
                        disabled={disabled}
                        aria-invalid={invalid || !isValid || undefined}
                        onChange={(event) => choose(event.target.value.trim())}
                    />
                </div>
            )}
            {similar && (
                <p className="flex items-center gap-1.5 text-xs text-warning [&_svg]:size-3.5">
                    <TriangleAlert aria-hidden="true" />
                    Mirip dengan warna {similar.name}. Boleh dipakai, tetapi
                    sulit dibedakan di chart.
                </p>
            )}
        </div>
    );
}
