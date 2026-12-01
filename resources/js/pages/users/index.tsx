import { Deferred, router, useForm, usePage } from '@inertiajs/react';
import {
    CircleCheck,
    Ellipsis,
    Lock,
    Mail,
    Pencil,
    Plus,
    UserRound,
    UserX,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { AvatarUpload } from '@/components/avatar-upload';
import { ContactFields } from '@/components/contact-fields';
import { DataTable } from '@/components/data-table';
import type { ActiveFilter, DataTableColumn } from '@/components/data-table';
import { DateRangePicker, formatRange } from '@/components/date-range-picker';
import { FilterSelect } from '@/components/filter-select';
import { PasswordField, TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { TableSkeleton } from '@/components/report-skeleton';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { UserAvatar } from '@/components/user-avatar';
import { useTableQuery } from '@/hooks/use-table-query';
import { reportFormErrors } from '@/lib/form-errors';
import { formatDate } from '@/lib/format';
import { dashboard } from '@/routes';
import { activate, deactivate, index, store, update } from '@/routes/users';
import type { Paginated, TableFilters } from '@/types/table';

type UserRow = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    avatar: string | null;
    isActive: boolean;
    createdAt: string | null;
};
type Props = { users?: Paginated<UserRow>; filters: TableFilters };

export default function Users({ users, filters }: Props) {
    const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
    const [toggling, setToggling] = useState<UserRow | null>(null);

    const toggle = (user: UserRow) =>
        user.isActive
            ? router.delete(deactivate.url(user.id), {
                  preserveScroll: true,
                  preserveState: true,
              })
            : router.post(
                  activate.url(user.id),
                  {},
                  { preserveScroll: true, preserveState: true },
              );

    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Pengaturan', href: index() },
                ]}
                title="User Management"
                description="Kelola akun yang bisa masuk ke dashboard."
                actions={
                    <Button onClick={() => setEditing('new')}>
                        <Plus /> Tambah user
                    </Button>
                }
            />
            <Card>
                <CardContent>
                    <Deferred data="users" fallback={<TableSkeleton />}>
                        {users ? (
                            <UserTable
                                users={users}
                                filters={filters}
                                onEdit={setEditing}
                                onToggle={setToggling}
                            />
                        ) : (
                            <TableSkeleton />
                        )}
                    </Deferred>
                </CardContent>
            </Card>
            {editing && (
                <UserDialog
                    user={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}
            <AlertDialog
                open={toggling !== null}
                onOpenChange={(open) => !open && setToggling(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {toggling?.isActive ? 'Nonaktifkan' : 'Aktifkan'}{' '}
                            {toggling?.name}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {toggling?.isActive
                                ? 'User langsung keluar dari semua perangkat dan tidak bisa masuk sampai diaktifkan lagi.'
                                : 'User bisa masuk lagi dengan password lamanya.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            variant={
                                toggling?.isActive ? 'destructive' : 'default'
                            }
                            onClick={() => toggling && toggle(toggling)}
                        >
                            {toggling?.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

function UserTable({
    users,
    filters,
    onEdit,
    onToggle,
}: {
    users: Paginated<UserRow>;
    filters: TableFilters;
    onEdit: (user: UserRow) => void;
    onToggle: (user: UserRow) => void;
}) {
    const { auth } = usePage().props;
    const query = useTableQuery(filters, ['users', 'filters']);
    const value = (key: string) => String(filters[key] ?? '');

    const columns: DataTableColumn<UserRow>[] = [
        {
            id: 'name',
            header: 'User',
            cell: (user) => (
                <div className="flex items-center gap-3">
                    <UserAvatar name={user.name} src={user.avatar} />
                    <div className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold">
                            {user.name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                            {user.email}
                        </span>
                    </div>
                </div>
            ),
            sortValue: () => null,
        },
        {
            id: 'phone',
            header: 'Telepon',
            cell: (user) => user.phone ?? '—',
            canHide: true,
        },
        {
            id: 'address',
            header: 'Alamat',
            cell: (user) => (
                <span
                    className="block max-w-56 truncate"
                    title={user.address ?? undefined}
                >
                    {user.address ?? '—'}
                </span>
            ),
            canHide: true,
        },
        {
            id: 'created_at',
            header: 'Dibuat',
            cell: (user) => formatDate(user.createdAt),
            sortValue: () => null,
            canHide: true,
        },
        {
            id: 'status',
            header: 'Status',
            cell: (user) => (
                <Badge variant={user.isActive ? 'success' : 'danger'}>
                    {user.isActive ? 'Aktif' : 'Nonaktif'}
                </Badge>
            ),
        },
        {
            id: 'action',
            header: 'Aksi',
            align: 'right',
            cell: (user) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Aksi untuk ${user.name}`}
                        >
                            <Ellipsis />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                            <DropdownMenuItem onSelect={() => onEdit(user)}>
                                <Pencil /> Ubah
                            </DropdownMenuItem>
                            {user.id !== auth.user.id && (
                                <DropdownMenuItem
                                    variant={
                                        user.isActive
                                            ? 'destructive'
                                            : 'default'
                                    }
                                    onSelect={() => onToggle(user)}
                                >
                                    {user.isActive ? (
                                        <UserX />
                                    ) : (
                                        <CircleCheck />
                                    )}
                                    {user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    const active: ActiveFilter[] = [];

    if (value('status') !== '') {
        active.push({
            label: `Status: ${value('status') === 'active' ? 'Aktif' : 'Nonaktif'}`,
            onRemove: () => query.set({ status: '' }),
        });
    }

    if (value('from') !== '' || value('to') !== '') {
        active.push({
            label: `Dibuat: ${formatRange(value('from'), value('to'))}`,
            onRemove: () => query.set({ from: '', to: '' }),
        });
    }

    return (
        <DataTable
            data={users}
            server={query.server}
            columns={columns}
            rowKey={(user) => user.id}
            search={{
                placeholder: 'Cari nama, email, atau telepon',
                value: filters.search,
                onChange: (search) => query.set({ search }),
            }}
            filters={
                <>
                    <FilterSelect
                        label="Semua status"
                        value={value('status')}
                        onChange={(status) => query.set({ status })}
                        options={[
                            { value: 'active', label: 'Aktif' },
                            { value: 'inactive', label: 'Nonaktif' },
                        ]}
                    />
                    <DateRangePicker
                        from={value('from')}
                        to={value('to')}
                        onChange={(from, to) => query.set({ from, to })}
                    />
                </>
            }
            activeFilters={active}
            onClearFilters={() =>
                query.set({ search: '', status: '', from: '', to: '' })
            }
        />
    );
}

function UserDialog({
    user,
    onClose,
}: {
    user: UserRow | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        password: '',
        phone: user?.phone ?? '',
        address: user?.address ?? '',
        avatar: null as File | null,
        remove_avatar: false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        // Files can only be sent with POST, so an update is spoofed.
        form.transform((data) => ({
            ...data,
            remove_avatar: data.remove_avatar ? 1 : 0,
            ...(user ? { _method: 'put' } : {}),
        }));
        form.post(user ? update.url(user.id) : store.url(), {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
            onSuccess: onClose,
            onError: reportFormErrors,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>
                        {user ? 'Ubah user' : 'Tambah user'}
                    </DialogTitle>
                    <DialogDescription>
                        {user
                            ? 'Password boleh dikosongkan jika tidak diganti.'
                            : 'User baru langsung aktif dan bisa masuk.'}
                    </DialogDescription>
                </DialogHeader>
                <form
                    noValidate
                    onSubmit={submit}
                    className="flex flex-col gap-6"
                >
                    <FieldGroup>
                        <AvatarUpload
                            name={form.data.name}
                            file={form.data.avatar}
                            currentUrl={user?.avatar ?? null}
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
                        <div className="grid gap-5 sm:grid-cols-2">
                            <TextField
                                id="name"
                                label="Nama"
                                icon={UserRound}
                                placeholder="Contoh: Budi Santoso"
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
                                required
                                disabled={form.processing}
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                error={form.errors.email}
                            />
                        </div>
                        <PasswordField
                            id="password"
                            label="Password"
                            icon={Lock}
                            placeholder={
                                user
                                    ? 'Kosongkan jika tidak diganti'
                                    : 'Minimal 12 karakter'
                            }
                            description="Huruf besar, huruf kecil, angka, dan simbol."
                            autoComplete="new-password"
                            required={!user}
                            disabled={form.processing}
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                            error={form.errors.password}
                        />
                        <ContactFields
                            data={form.data}
                            errors={form.errors}
                            disabled={form.processing}
                            onChange={(field, value) =>
                                form.setData(field, value)
                            }
                        />
                    </FieldGroup>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing && <Spinner />}
                            {user ? 'Simpan perubahan' : 'Tambah user'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
