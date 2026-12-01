import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { CircleAlert, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, FieldSeparator } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';

type Props = {
    routes?: {
        options: UrlMethodPair;
        submit: UrlMethodPair;
    };
    label?: string;
    disabled?: boolean;
};

export default function PasskeyVerify({
    routes,
    label = 'Masuk dengan passkey',
    disabled = false,
}: Props) {
    const { verify, isLoading, error, isSupported } = usePasskeyVerify({
        ...(routes && {
            routes: {
                options: routes.options.url,
                submit: routes.submit.url,
            },
        }),
        onSuccess: (response) => {
            router.visit(response.redirect ?? '/dashboard');
        },
    });

    if (!isSupported) {
        return null;
    }

    return (
        <div className="flex flex-col gap-5">
            <FieldSeparator className="my-0">atau</FieldSeparator>
            <div className="flex flex-col gap-2">
                <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={verify}
                    disabled={isLoading || disabled}
                >
                    {isLoading ? <Spinner /> : <KeyRound />}
                    {label}
                </Button>
                {error && (
                    <FieldError>
                        <CircleAlert />
                        {error}
                    </FieldError>
                )}
            </div>
        </div>
    );
}
