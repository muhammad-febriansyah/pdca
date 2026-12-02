import { Form } from '@inertiajs/react';
import { Lock, Save } from 'lucide-react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import { PasswordField } from '@/components/form-field';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManageTwoFactor from '@/components/manage-two-factor';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { reportFormErrors } from '@/lib/form-errors';
import { dashboard } from '@/routes';
import { edit as profile } from '@/routes/profile';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Akun', href: profile() },
                ]}
                title="Keamanan"
                description="Atur password, verifikasi dua langkah, dan passkey."
            />
            <div className="grid items-start gap-5 xl:grid-cols-2">
                <SectionCard
                    title="Ganti password"
                    description="Gunakan password panjang yang tidak dipakai di tempat lain."
                >
                    <Form
                        {...SecurityController.update.form()}
                        noValidate
                        options={{ preserveScroll: true }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        onError={reportFormErrors}
                    >
                        {({ errors, processing }) => (
                            <FieldGroup>
                                <PasswordField
                                    id="current_password"
                                    name="current_password"
                                    label="Password sekarang"
                                    icon={Lock}
                                    placeholder="Masukkan password sekarang"
                                    autoComplete="current-password"
                                    required
                                    disabled={processing}
                                    error={errors.current_password}
                                />
                                <PasswordField
                                    id="password"
                                    name="password"
                                    label="Password baru"
                                    icon={Lock}
                                    placeholder="Minimal 12 karakter"
                                    description="Huruf besar, huruf kecil, angka, dan simbol."
                                    autoComplete="new-password"
                                    passwordrules={props.passwordRules}
                                    required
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
                                    passwordrules={props.passwordRules}
                                    required
                                    disabled={processing}
                                    error={errors.password_confirmation}
                                />
                                <Button
                                    type="submit"
                                    className="self-end"
                                    disabled={processing}
                                    data-test="update-password-button"
                                >
                                    {processing ? <Spinner /> : <Save />}
                                    Simpan password
                                </Button>
                            </FieldGroup>
                        )}
                    </Form>
                </SectionCard>
                <div className="flex min-w-0 flex-col gap-5">
                    <ManageTwoFactor
                        canManageTwoFactor={props.canManageTwoFactor}
                        requiresConfirmation={props.requiresConfirmation}
                        twoFactorEnabled={props.twoFactorEnabled}
                    />
                    <ManagePasskeys
                        canManagePasskeys={props.canManagePasskeys}
                        passkeys={props.passkeys}
                    />
                </div>
            </div>
        </>
    );
}
