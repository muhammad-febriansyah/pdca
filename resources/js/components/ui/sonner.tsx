import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { Spinner } from '@/components/ui/spinner';
import { useFlashToast } from '@/hooks/use-flash-toast';

function Toaster({ ...props }: ToasterProps) {
    useFlashToast();

    return (
        <Sonner
            theme="light"
            className="toaster group"
            position="top-right"
            richColors
            closeButton
            icons={{
                success: <CircleCheck className="size-5" />,
                warning: <TriangleAlert className="size-5" />,
                error: <CircleAlert className="size-5" />,
                info: <Info className="size-5" />,
                loading: <Spinner className="size-5" />,
            }}
            toastOptions={{ classNames: { title: 'font-medium!', toast: 'gap-3!' } }}
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--success-bg': 'var(--success)',
                    '--success-text': 'var(--primary-foreground)',
                    '--success-border': 'var(--success)',
                    '--warning-bg': 'var(--toast-warning)',
                    '--warning-text': 'var(--primary-foreground)',
                    '--warning-border': 'var(--toast-warning)',
                    '--error-bg': 'var(--danger)',
                    '--error-text': 'var(--primary-foreground)',
                    '--error-border': 'var(--danger)',
                    '--info-bg': 'var(--primary)',
                    '--info-text': 'var(--primary-foreground)',
                    '--info-border': 'var(--primary)',
                    '--border-radius': '12px',
                    fontFamily: 'var(--font-sans)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
