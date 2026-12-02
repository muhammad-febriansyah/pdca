import { useForm, usePage } from '@inertiajs/react';
import { Mail, Save, UserRound } from 'lucide-react';
import type { FormEvent } from 'react';
import { AvatarUpload } from '@/components/avatar-upload';
import { ContactFields } from '@/components/contact-fields';
import { TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { reportFormErrors } from '@/lib/form-errors';
import { dashboard } from '@/routes';
import { edit, update } from '@/routes/profile';

export default function Profile() {
    const { user } = usePage().props.auth;
    const form = useForm({
        name: user.name,
        email: user.email,
        phone: user.phone ?? '',
        address: user.address ?? '',
        avatar: null as File | null,
        remove_avatar: false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            remove_avatar: data.remove_avatar ? 1 : 0,
            _method: 'patch',
        }));
        form.post(update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () =>
                form.setData((data) => ({
                    ...data,
                    avatar: null,
                    remove_avatar: false,
                })),
            onError: reportFormErrors,
        });
    };

    return (
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Akun', href: edit() },
                ]}
                title="Profil"
                description="Perbarui foto, data diri, dan kontak kamu."
                actions={
                    <Button
                        type="submit"
                        disabled={form.processing}
                        data-test="update-profile-button"
                    >
                        {form.processing ? <Spinner /> : <Save />}
                        Simpan perubahan
                    </Button>
                }
            />
            <div className="grid items-start gap-5 xl:grid-cols-[1.45fr_1fr]">
                <SectionCard title="Data diri">
                    <FieldGroup>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <TextField
                                id="name"
                                label="Nama"
                                icon={UserRound}
                                placeholder="Contoh: Budi Santoso"
                                autoComplete="name"
                                required
                                disabled={form.processing}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                error={form.errors.name}
                            />
                            <TextField
                                id="email"
                                label="Email"
                                type="email"
                                icon={Mail}
                                placeholder="nama@perusahaan.com"
                                autoComplete="username"
                                required
                                disabled={form.processing}
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                error={form.errors.email}
                            />
                        </div>
                        <ContactFields
                            data={form.data}
                            errors={form.errors}
                            disabled={form.processing}
                            onChange={(field, value) =>
                                form.setData(field, value)
                            }
                        />
                    </FieldGroup>
                </SectionCard>
                <SectionCard title="Foto">
                    <AvatarUpload
                        name={form.data.name}
                        file={form.data.avatar}
                        currentUrl={user.avatar}
                        isRemoved={form.data.remove_avatar}
                        error={form.errors.avatar}
                        disabled={form.processing}
                        onChange={(avatar) =>
                            form.setData((data) => ({
                                ...data,
                                avatar,
                                remove_avatar: avatar
                                    ? false
                                    : data.remove_avatar,
                            }))
                        }
                        onRemove={() => form.setData('remove_avatar', true)}
                    />
                </SectionCard>
            </div>
        </form>
    );
}
