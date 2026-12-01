import { FileUpload } from '@/components/file-upload';
import { FormField } from '@/components/form-field';
import { useInitials } from '@/hooks/use-initials';

export function AvatarUpload({
    name,
    file,
    currentUrl,
    isRemoved,
    error,
    disabled,
    onChange,
    onRemove,
}: {
    name: string;
    file: File | null;
    currentUrl: string | null;
    isRemoved: boolean;
    error?: string;
    disabled: boolean;
    onChange: (file: File | null) => void;
    onRemove: () => void;
}) {
    const getInitials = useInitials();

    return (
        <FormField id="avatar" label="Avatar" error={undefined}>
            <FileUpload
                id="avatar"
                variant="avatar"
                accept={['.jpg', '.jpeg', '.png', '.webp']}
                maxSize={2 * 1024 * 1024}
                placeholder="Seret foto ke sini atau pilih file"
                hint="JPG, PNG, atau WebP, maksimal 2 MB"
                file={file}
                onChange={onChange}
                currentUrl={isRemoved ? null : currentUrl}
                onRemoveCurrent={onRemove}
                fallback={name ? getInitials(name) : undefined}
                error={error}
                disabled={disabled}
            />
        </FormField>
    );
}
