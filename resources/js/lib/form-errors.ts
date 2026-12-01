import { toast } from 'sonner';

/**
 * Tell the user once that the form needs attention, then move to the first invalid field.
 */
export function reportFormErrors(errors: Record<string, string>): void {
    const messages = Object.values(errors);

    toast.error(
        messages.length === 1
            ? messages[0]
            : `Periksa ${messages.length} field yang belum sesuai`,
        { id: 'form-errors', duration: 8000 },
    );

    requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>(
            '[aria-invalid="true"]',
        );

        field?.focus({ preventScroll: true });
        field?.scrollIntoView({ block: 'center' });
    });
}
