import { Form, Head } from '@inertiajs/react';
import { Lock, ShieldCheck } from 'lucide-react';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import { PasswordField } from '@/components/form-field';
import PasskeyVerify from '@/components/passkey-verify';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { reportFormErrors } from '@/lib/form-errors';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    return (
        <>
            <Head title="Konfirmasi password" />

            <Form
                {...store.form()}
                noValidate
                resetOnSuccess={['password']}
                onError={reportFormErrors}
            >
                {({ processing, errors }) => (
                    <FieldGroup>
                        <PasswordField
                            id="password"
                            name="password"
                            label="Password"
                            icon={Lock}
                            placeholder="Masukkan password"
                            autoComplete="current-password"
                            autoFocus
                            required
                            disabled={processing}
                            error={errors.password}
                        />
                        <Button
                            type="submit"
                            size="lg"
                            disabled={processing}
                            data-test="confirm-password-button"
                        >
                            {processing ? <Spinner /> : <ShieldCheck />}
                            Konfirmasi
                        </Button>
                        <PasskeyVerify
                            routes={{
                                options: confirmOptions(),
                                submit: confirmStore(),
                            }}
                            label="Konfirmasi dengan passkey"
                            disabled={processing}
                        />
                    </FieldGroup>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Konfirmasi password',
    description: 'Masukkan password untuk melanjutkan.',
};
