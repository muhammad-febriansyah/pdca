import { Form, Head } from '@inertiajs/react';
import { CircleAlert, CircleCheck, Lock, LogIn, Mail } from 'lucide-react';
import { PasswordField, TextField } from '@/components/form-field';
import PasskeyVerify from '@/components/passkey-verify';
import TextLink from '@/components/text-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useThrottleCountdown } from '@/hooks/use-throttle-countdown';
import { reportFormErrors } from '@/lib/form-errors';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const retryIn = useThrottleCountdown();

    return (
        <>
            <Head title="Masuk" />

            {retryIn > 0 && (
                <Alert variant="destructive">
                    <CircleAlert />
                    <AlertDescription>
                        Terlalu banyak percobaan. Coba lagi dalam {retryIn}{' '}
                        detik.
                    </AlertDescription>
                </Alert>
            )}

            {status && retryIn === 0 && (
                <Alert variant="success">
                    <CircleCheck />
                    <AlertDescription>{status}</AlertDescription>
                </Alert>
            )}

            <Form
                {...store.form()}
                noValidate
                resetOnSuccess={['password']}
                onError={reportFormErrors}
            >
                {({ processing, errors }) => (
                    <FieldGroup>
                        <TextField
                            id="email"
                            name="email"
                            type="email"
                            label="Email"
                            icon={Mail}
                            placeholder="nama@perusahaan.com"
                            autoComplete="username"
                            autoFocus
                            required
                            disabled={processing}
                            error={errors.email}
                        />
                        <PasswordField
                            id="password"
                            name="password"
                            label="Password"
                            icon={Lock}
                            placeholder="Masukkan password"
                            autoComplete="current-password"
                            required
                            disabled={processing}
                            error={errors.password}
                            labelAction={
                                canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="text-sm"
                                    >
                                        Lupa password?
                                    </TextLink>
                                )
                            }
                        />
                        <Field orientation="horizontal">
                            <Checkbox
                                id="remember"
                                name="remember"
                                disabled={processing}
                            />
                            <FieldLabel
                                htmlFor="remember"
                                className="cursor-pointer font-normal"
                            >
                                Ingat saya di perangkat ini
                            </FieldLabel>
                        </Field>
                        <Button
                            type="submit"
                            size="lg"
                            disabled={processing || retryIn > 0}
                            data-test="login-button"
                        >
                            {processing ? <Spinner /> : <LogIn />}
                            Masuk
                        </Button>
                        <PasskeyVerify disabled={processing} />
                    </FieldGroup>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Masuk',
    description: 'Gunakan email dan password akun kamu.',
};
