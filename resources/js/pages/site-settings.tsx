import { router, useForm, usePage } from '@inertiajs/react';
import { Mail, Phone, RotateCcw, Save, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { FileUpload } from '@/components/file-upload';
import { FormField, TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { reportFormErrors } from '@/lib/form-errors';
import { dashboard } from '@/routes';
import { edit, reset, update } from '@/routes/site-settings';

type Setting = Record<
    | 'site_name'
    | 'dashboard_title'
    | 'company_name'
    | 'email'
    | 'phone'
    | 'address'
    | 'footer_text',
    string | null
> & { has_logo: boolean; has_favicon: boolean };

export default function SiteSettings({ setting }: { setting: Setting }) {
    // Remount after a save or reset, so the form always starts from what is stored.
    return <SettingForm key={JSON.stringify(setting)} setting={setting} />;
}

function usePreview(file: File | null): string | null {
    const [source, setSource] = useState<File | null>(null);
    const [url, setUrl] = useState<string | null>(null);

    if (file !== source) {
        if (url) {
            URL.revokeObjectURL(url);
        }

        setSource(file);
        setUrl(file ? URL.createObjectURL(file) : null);
    }

    return url;
}

function SettingForm({ setting }: { setting: Setting }) {
    const { site } = usePage().props;
    const [isResetting, setIsResetting] = useState(false);
    const form = useForm({
        site_name: setting.site_name ?? '',
        dashboard_title: setting.dashboard_title ?? '',
        company_name: setting.company_name ?? '',
        email: setting.email ?? '',
        phone: setting.phone ?? '',
        address: setting.address ?? '',
        footer_text: setting.footer_text ?? '',
        logo: null as File | null,
        favicon: null as File | null,
        remove_logo: false,
        remove_favicon: false,
    });

    const logo =
        usePreview(form.data.logo) ??
        (form.data.remove_logo ? '/images/logo.png' : site.logo);
    const favicon =
        usePreview(form.data.favicon) ??
        (form.data.remove_favicon ? '/images/favicon.png' : site.favicon);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            remove_logo: data.remove_logo ? 1 : 0,
            remove_favicon: data.remove_favicon ? 1 : 0,
            _method: 'put',
        }));
        form.post(update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onError: reportFormErrors,
        });
    };

    const field = (
        name:
            | 'site_name'
            | 'dashboard_title'
            | 'company_name'
            | 'email'
            | 'phone'
            | 'footer_text',
    ) => ({
        id: name,
        disabled: form.processing,
        value: form.data[name],
        onChange: (event: { target: { value: string } }) =>
            form.setData(name, event.target.value),
        error: form.errors[name],
    });

    return (
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Pengaturan', href: edit() },
                ]}
                title="Setting Website"
                description="Atur nama, logo, favicon, dan identitas website."
                actions={
                    <>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    disabled={isResetting || form.processing}
                                >
                                    {isResetting ? <Spinner /> : <RotateCcw />}
                                    Kembali ke default
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        Kembalikan ke default?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Nama, logo, favicon, dan kontak kembali
                                        ke pengaturan awal. Gambar yang diunggah
                                        akan dihapus.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>
                                        <X /> Batal
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                        variant="destructive"
                                        onClick={() =>
                                            router.delete(reset.url(), {
                                                preserveScroll: true,
                                                onStart: () =>
                                                    setIsResetting(true),
                                                onFinish: () =>
                                                    setIsResetting(false),
                                            })
                                        }
                                    >
                                        <RotateCcw /> Kembalikan
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? <Spinner /> : <Save />}
                            Simpan perubahan
                        </Button>
                    </>
                }
            />
            <div className="grid items-start gap-5 xl:grid-cols-[1.45fr_1fr]">
                <div className="flex min-w-0 flex-col gap-5">
                    <SectionCard title="Identitas">
                        <FieldGroup>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <TextField
                                    {...field('site_name')}
                                    label="Nama web"
                                    placeholder="Contoh: SIMGROUP Dashboard"
                                    required
                                />
                                <TextField
                                    {...field('dashboard_title')}
                                    label="Judul dashboard"
                                    placeholder="Contoh: Performance Dashboard"
                                    required
                                />
                            </div>
                            <TextField
                                {...field('company_name')}
                                label="Nama perusahaan"
                                placeholder="Contoh: PT SIM Group"
                            />
                            <TextField
                                {...field('footer_text')}
                                label="Teks footer"
                                placeholder="Contoh: © 2026 SIMGROUP"
                            />
                        </FieldGroup>
                    </SectionCard>
                    <SectionCard title="Logo dan favicon">
                        <div className="grid gap-5 md:grid-cols-2">
                            <FormField id="logo" label="Logo">
                                <FileUpload
                                    id="logo"
                                    variant="image"
                                    accept={['.png', '.jpg', '.jpeg', '.webp']}
                                    maxSize={2 * 1024 * 1024}
                                    placeholder="Seret gambar ke sini atau pilih file"
                                    hint="PNG, JPG, atau WebP, maks. 2 MB"
                                    file={form.data.logo}
                                    onChange={(file) =>
                                        form.setData((data) => ({
                                            ...data,
                                            logo: file,
                                            remove_logo: file
                                                ? false
                                                : data.remove_logo,
                                        }))
                                    }
                                    currentUrl={logo}
                                    onRemoveCurrent={
                                        setting.has_logo &&
                                        !form.data.remove_logo
                                            ? () =>
                                                  form.setData(
                                                      'remove_logo',
                                                      true,
                                                  )
                                            : undefined
                                    }
                                    error={form.errors.logo}
                                    disabled={form.processing}
                                />
                            </FormField>
                            <FormField id="favicon" label="Favicon">
                                <FileUpload
                                    id="favicon"
                                    variant="icon"
                                    accept={['.png', '.ico']}
                                    maxSize={512 * 1024}
                                    placeholder="Seret gambar ke sini atau pilih file"
                                    hint="PNG atau ICO, maks. 512 KB"
                                    file={form.data.favicon}
                                    onChange={(file) =>
                                        form.setData((data) => ({
                                            ...data,
                                            favicon: file,
                                            remove_favicon: file
                                                ? false
                                                : data.remove_favicon,
                                        }))
                                    }
                                    currentUrl={favicon}
                                    onRemoveCurrent={
                                        setting.has_favicon &&
                                        !form.data.remove_favicon
                                            ? () =>
                                                  form.setData(
                                                      'remove_favicon',
                                                      true,
                                                  )
                                            : undefined
                                    }
                                    error={form.errors.favicon}
                                    disabled={form.processing}
                                />
                            </FormField>
                        </div>
                    </SectionCard>
                    <SectionCard title="Kontak">
                        <FieldGroup>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <TextField
                                    {...field('email')}
                                    label="Email"
                                    type="email"
                                    icon={Mail}
                                    placeholder="info@perusahaan.com"
                                />
                                <TextField
                                    {...field('phone')}
                                    label="Telepon"
                                    type="tel"
                                    icon={Phone}
                                    placeholder="Contoh: 021 1234 5678"
                                />
                            </div>
                            <FormField
                                id="address"
                                label="Alamat"
                                error={form.errors.address}
                            >
                                <Textarea
                                    id="address"
                                    placeholder="Jalan, nomor, kota, kode pos"
                                    disabled={form.processing}
                                    value={form.data.address}
                                    aria-invalid={
                                        form.errors.address ? true : undefined
                                    }
                                    onChange={(event) =>
                                        form.setData(
                                            'address',
                                            event.target.value,
                                        )
                                    }
                                />
                            </FormField>
                        </FieldGroup>
                    </SectionCard>
                </div>
                <SectionCard
                    title="Preview"
                    description="Tab browser dan sidebar"
                    className="xl:sticky xl:top-20"
                >
                    <div
                        aria-hidden="true"
                        className="overflow-hidden rounded-lg bg-secondary"
                    >
                        <div className="px-3 pt-2">
                            <div className="inline-flex max-w-full items-center gap-2 rounded-t-lg bg-card px-3.5 py-2 text-xs">
                                <img
                                    src={favicon}
                                    alt=""
                                    className="size-4 shrink-0 object-contain"
                                />
                                <span className="truncate">
                                    {form.data.site_name || 'Nama web'}
                                </span>
                            </div>
                        </div>
                        <div className="bg-background p-4">
                            <div className="flex flex-col gap-2.5 rounded-lg bg-card p-4">
                                <img
                                    src={logo}
                                    alt=""
                                    className="h-10 max-w-37.5 object-contain object-left"
                                />
                                <span className="h-8 rounded-full bg-accent" />
                                <span className="h-8 rounded-full bg-muted" />
                                <span className="h-8 rounded-full bg-muted" />
                            </div>
                            <p className="pt-3 text-center text-xs text-muted-foreground">
                                {form.data.footer_text || 'Teks footer'}
                            </p>
                        </div>
                    </div>
                </SectionCard>
            </div>
        </form>
    );
}
