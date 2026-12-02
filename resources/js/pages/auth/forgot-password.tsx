import { Form, Head } from '@inertiajs/react';
import { CircleCheck, Mail, Send } from 'lucide-react';
import { TextField } from '@/components/form-field';
import TextLink from '@/components/text-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { reportFormErrors } from '@/lib/form-errors';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Lupa password" />

            {status && (
                <Alert variant="success">
                    <CircleCheck />
                    <AlertDescription>{status}</AlertDescription>
                </Alert>
            )}

            <Form {...email.form()} noValidate onError={reportFormErrors}>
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
                        <Button
                            type="submit"
                            size="lg"
                            disabled={processing}
                            data-test="email-password-reset-link-button"
                        >
                            {processing ? <Spinner /> : <Send />}
                            Kirim link reset
                        </Button>
                    </FieldGroup>
                )}
            </Form>

            <p className="text-center text-sm text-muted-foreground">
                Ingat password? <TextLink href={login()}>Masuk</TextLink>
            </p>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa password',
    description: 'Masukkan email untuk menerima link reset password.',
};
