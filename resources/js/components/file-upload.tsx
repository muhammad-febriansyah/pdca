import {
    CircleAlert,
    FileSpreadsheet,
    ImageUp,
    Trash2,
    Upload,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import {
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
} from '@/components/ui/attachment';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';

type Props = {
    id?: string;
    name?: string;
    variant: 'dropzone' | 'image' | 'icon' | 'avatar';
    accept: string[];
    maxSize: number;
    placeholder: string;
    hint: string;
    file: File | null;
    onChange: (file: File | null) => void;
    /** The image in use now, shown until another one is chosen. */
    currentUrl?: string | null;
    onRemoveCurrent?: () => void;
    fallback?: ReactNode;
    error?: string;
    progress?: number | null;
    disabled?: boolean;
};

const extension = (name: string) =>
    name.slice(name.lastIndexOf('.')).toLowerCase();

export function FileUpload({
    variant,
    accept,
    maxSize,
    placeholder,
    hint,
    file,
    onChange,
    currentUrl,
    onRemoveCurrent,
    fallback,
    error,
    progress = null,
    disabled = false,
    ...props
}: Props) {
    const generatedId = useId();
    const id = props.id ?? generatedId;
    const [isOver, setIsOver] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const isImage = variant !== 'dropzone';
    const message = problem ?? error;

    useEffect(() => {
        const url = file && isImage ? URL.createObjectURL(file) : null;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreview(url);

        return () => {
            if (url) {
                URL.revokeObjectURL(url);
            }
        };
    }, [file, isImage]);

    const choose = (chosen: File | undefined) => {
        if (!chosen) {
            return;
        }

        if (!accept.includes(extension(chosen.name))) {
            setProblem(
                `Format ${extension(chosen.name)} tidak didukung. Gunakan ${accept.join(', ')}.`,
            );

            return;
        }

        if (chosen.size > maxSize) {
            setProblem(
                `Ukuran ${formatFileSize(chosen.size)} melebihi batas ${formatFileSize(maxSize)}.`,
            );

            return;
        }

        setProblem(null);
        onChange(chosen);
    };

    const drop = (event: DragEvent) => {
        event.preventDefault();
        setIsOver(false);

        if (!disabled) {
            choose(event.dataTransfer.files[0]);
        }
    };

    const input = (
        <input
            id={id}
            name={props.name}
            type="file"
            className="sr-only"
            accept={accept.join(',')}
            disabled={disabled}
            aria-label={placeholder}
            aria-invalid={message ? true : undefined}
            onChange={(event) => {
                choose(event.target.files?.[0]);
                event.target.value = '';
            }}
        />
    );

    const note = message && (
        <p
            role="alert"
            className="flex items-center gap-1.5 text-xs text-destructive [&_svg]:size-3.5 [&_svg]:shrink-0"
        >
            <CircleAlert />
            {message}
        </p>
    );

    if (variant === 'dropzone' && file) {
        const isUploading = progress !== null;

        return (
            <div className="flex flex-col gap-2">
                <Attachment
                    state={
                        message ? 'error' : isUploading ? 'uploading' : 'done'
                    }
                    className="w-full"
                >
                    <AttachmentMedia className="size-12 bg-success-soft text-success">
                        <FileSpreadsheet />
                    </AttachmentMedia>
                    <AttachmentContent>
                        <AttachmentTitle>{file.name}</AttachmentTitle>
                        <AttachmentDescription>
                            {formatFileSize(file.size)} ·{' '}
                            {isUploading
                                ? `Mengupload ${progress}%`
                                : 'Siap diimport'}
                        </AttachmentDescription>
                        {isUploading && (
                            <Progress
                                className="mt-2"
                                value={progress}
                                aria-label="Progress upload"
                            />
                        )}
                    </AttachmentContent>
                    <AttachmentActions>
                        {isUploading ? (
                            <Spinner className="mx-3 text-primary" />
                        ) : (
                            <AttachmentAction
                                type="button"
                                aria-label="Hapus file"
                                onClick={() => onChange(null)}
                            >
                                <Trash2 />
                            </AttachmentAction>
                        )}
                    </AttachmentActions>
                </Attachment>
                {note}
            </div>
        );
    }

    const image = preview ?? currentUrl ?? null;
    const canRemove = file !== null || (currentUrl && onRemoveCurrent);

    return (
        <div className="flex flex-col gap-2">
            <label
                htmlFor={id}
                onDragOver={(event) => {
                    event.preventDefault();
                    setIsOver(true);
                }}
                onDragLeave={() => setIsOver(false)}
                onDrop={drop}
                className={cn(
                    'flex cursor-pointer items-center justify-center gap-4 rounded-2xl border-[1.5px] border-dashed border-chart-neutral/50 bg-background p-4 text-center transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-primary',
                    variant === 'dropzone' ? 'min-h-50 flex-col' : 'min-h-24',
                    variant === 'avatar' && 'justify-start text-left',
                    isOver && 'border-primary bg-accent',
                    message && 'border-destructive',
                    disabled && 'cursor-not-allowed opacity-60',
                )}
            >
                {input}
                {isImage && (image || fallback) ? (
                    <span
                        className={cn(
                            'grid shrink-0 place-items-center overflow-hidden',
                            variant === 'avatar' &&
                                'size-18 rounded-full bg-accent text-xl font-semibold text-primary',
                            variant === 'image' &&
                                'h-18 w-36 rounded-lg bg-card p-2',
                            variant === 'icon' &&
                                'size-18 rounded-lg bg-card p-4',
                        )}
                    >
                        {image ? (
                            <img
                                src={image}
                                alt=""
                                className={cn(
                                    'size-full',
                                    variant === 'avatar'
                                        ? 'object-cover'
                                        : 'object-contain',
                                )}
                            />
                        ) : (
                            fallback
                        )}
                    </span>
                ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-primary [&_svg]:size-6">
                        {isImage ? <ImageUp /> : <Upload />}
                    </span>
                )}
                <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold">
                        {isOver
                            ? 'Lepaskan file di sini'
                            : (file?.name ?? placeholder)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {hint}
                    </span>
                </span>
            </label>
            {canRemove && (
                <button
                    type="button"
                    className="flex cursor-pointer items-center gap-1.5 self-start rounded-sm text-xs font-medium text-destructive outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5"
                    onClick={() =>
                        file ? onChange(null) : onRemoveCurrent?.()
                    }
                >
                    <Trash2 />
                    {file ? 'Batalkan pilihan' : 'Hapus gambar'}
                </button>
            )}
            {note}
        </div>
    );
}
