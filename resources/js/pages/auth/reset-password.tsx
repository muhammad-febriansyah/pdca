import { Form, Head } from '@inertiajs/react';
import { Lock, Mail, Save } from 'lucide-react';
import { PasswordField, TextField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { reportFormErrors } from '@/lib/form-errors';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    return (
        <>
            <Head title="Buat password baru" />

            <Form
                {...update.form()}
                noValidate
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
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
                            value={email}
                            readOnly
                            error={errors.email}
                        />
                        <PasswordField
                            id="password"
                            name="password"
                            label="Password baru"
                            icon={Lock}
                            placeholder="Minimal 12 karakter"
                            description="Gunakan huruf besar, huruf kecil, angka, dan simbol."
                            autoComplete="new-password"
                            autoFocus
                            required
                            passwordrules={passwordRules}
                            disabled={processing}
                            error={errors.password}
                        />
                        <PasswordField
                            id="password_confirmation"
                            name="password_confirmation"
                            label="Ulangi password"
                            icon={Lock}
                            placeholder="Ketik ulang password baru"
                            autoComplete="new-password"
                            required
                            passwordrules={passwordRules}
                            disabled={processing}
                            error={errors.password_confirmation}
                        />
                        <Button
                            type="submit"
                            size="lg"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing ? <Spinner /> : <Save />}
                            Simpan password
                        </Button>
                    </FieldGroup>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Buat password baru',
    description: 'Password baru dipakai untuk masuk berikutnya.',
};
