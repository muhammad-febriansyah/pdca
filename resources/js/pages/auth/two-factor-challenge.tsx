import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { KeyRound, ShieldCheck, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { FormField, TextField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { Spinner } from '@/components/ui/spinner';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { reportFormErrors } from '@/lib/form-errors';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const [usesRecoveryCode, setUsesRecoveryCode] = useState(false);
    const [code, setCode] = useState('');

    setLayoutProps({
        title: 'Verifikasi dua langkah',
        description: usesRecoveryCode
            ? 'Masukkan salah satu kode pemulihan kamu.'
            : 'Masukkan kode dari aplikasi autentikator kamu.',
    });

    return (
        <>
            <Head title="Verifikasi dua langkah" />

            <Form
                {...store.form()}
                noValidate
                resetOnError
                resetOnSuccess={!usesRecoveryCode}
                onError={reportFormErrors}
            >
                {({ errors, processing, clearErrors }) => (
                    <FieldGroup>
                        {usesRecoveryCode ? (
                            <TextField
                                id="recovery_code"
                                name="recovery_code"
                                label="Kode pemulihan"
                                icon={KeyRound}
                                placeholder="Masukkan kode pemulihan"
                                autoComplete="one-time-code"
                                autoFocus
                                required
                                disabled={processing}
                                error={errors.recovery_code}
                            />
                        ) : (
                            <FormField
                                id="code"
                                label="Kode"
                                required
                                error={errors.code}
                            >
                                <InputOTP
                                    id="code"
                                    name="code"
                                    placeholder="000000"
                                    maxLength={OTP_MAX_LENGTH}
                                    value={code}
                                    onChange={setCode}
                                    disabled={processing}
                                    pattern={REGEXP_ONLY_DIGITS}
                                    autoFocus
                                    aria-required
                                    aria-invalid={
                                        errors.code ? true : undefined
                                    }
                                >
                                    <InputOTPGroup>
                                        {Array.from(
                                            { length: OTP_MAX_LENGTH },
                                            (_, index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                />
                                            ),
                                        )}
                                    </InputOTPGroup>
                                </InputOTP>
                            </FormField>
                        )}
                        <Button type="submit" size="lg" disabled={processing}>
                            {processing ? <Spinner /> : <ShieldCheck />}
                            Verifikasi
                        </Button>
                        <Button
                            type="button"
                            variant="link"
                            onClick={() => {
                                setUsesRecoveryCode((current) => !current);
                                clearErrors();
                                setCode('');
                            }}
                        >
                            {usesRecoveryCode ? <Smartphone /> : <KeyRound />}
                            {usesRecoveryCode
                                ? 'Pakai kode autentikator'
                                : 'Pakai kode pemulihan'}
                        </Button>
                    </FieldGroup>
                )}
            </Form>
        </>
    );
}
