import { router, useForm } from '@inertiajs/react';
import { CircleCheck, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { DataTable } from '@/components/data-table';
import type { ActiveFilter, DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FilterSelect } from '@/components/filter-select';
import { FormField, TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { FieldGroup } from '@/components/ui/field';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { reportFormErrors } from '@/lib/form-errors';
import { formatNumber } from '@/lib/format';
import { dashboard } from '@/routes';
import { index, store, update } from '@/routes/lob-mappings';
import {
    destroy as destroyLob,
    store as storeLob,
    update as updateLob,
} from '@/routes/lobs';

type Lob = {
    id: number;
    code: string;
    name: string;
    color: string;
    sort_order: number;
    mappings_count: number;
};
type Mapping = {
    id: number;
    lob_id: number;
    sheet: 'finance' | 'tad';
    metric: string;
    source_value: string;
    lob: { id: number; name: string; color: string };
};
type Unmapped = { name: string; rows: number; years: number[] };
type Props = {
    tab: 'mappings' | 'lobs';
    unmapped: Unmapped[];
    lobs: Lob[];
    mappings: Mapping[];
};

const SHEETS = { finance: 'Master Finance', tad: 'Master Closing TAD' };
const METRICS: Record<string, string> = {
    revenue: 'Revenue',
    gross_margin: 'Gross Margin',
    opex: 'Opex',
    gross_profit: 'Gross Profit',
    tad: 'TAD',
};

function LobName({ name, color }: { name: string; color: string }) {
    return (
        <span className="flex items-center gap-2">
            <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: `var(--${color})` }}
            />
            {name}
        </span>
    );
}

function LobSelect({
    id,
    lobs,
    value,
    onChange,
    invalid,
}: {
    id?: string;
    lobs: Lob[];
    value: string;
    onChange: (value: string) => void;
    invalid?: boolean;
}) {
    return (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger
                id={id}
                size={id ? 'default' : 'sm'}
                aria-label="Pilih LOB"
                aria-invalid={invalid || undefined}
                className={id ? 'w-full' : 'w-40'}
            >
                <SelectValue placeholder="Pilih LOB" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
                <SelectGroup>
                    {lobs.map((lob) => (
                        <SelectItem key={lob.id} value={String(lob.id)}>
                            {lob.name}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}

export default function LobMappings({ tab, unmapped, lobs, mappings }: Props) {
    const [editing, setEditing] = useState<Lob | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Lob | null>(null);
    const [mapping, setMapping] = useState<Mapping | null>(null);

    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Data', href: index() },
                ]}
                title="Mapping LOB"
                description="Cocokkan nama LOB di Excel dengan LOB di dashboard."
                actions={
                    <Button onClick={() => setEditing('new')}>
                        <Plus /> Tambah LOB
                    </Button>
                }
            />
            <SectionCard title="Belum dipetakan">
                <UnmappedTable unmapped={unmapped} lobs={lobs} />
            </SectionCard>
            <Card>
                <CardContent>
                    <Tabs key={tab} defaultValue={tab} className="gap-5">
                        <TabsList aria-label="Data">
                            <TabsTrigger value="mappings">Mapping</TabsTrigger>
                            <TabsTrigger value="lobs">Daftar LOB</TabsTrigger>
                        </TabsList>
                        <TabsContent value="mappings">
                            <MappingTable
                                mappings={mappings}
                                lobs={lobs}
                                onEdit={setMapping}
                            />
                        </TabsContent>
                        <TabsContent value="lobs">
                            <LobTable
                                lobs={lobs}
                                onEdit={setEditing}
                                onDelete={setDeleting}
                            />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
            {editing && (
                <LobDialog
                    lob={editing === 'new' ? null : editing}
                    nextOrder={
                        Math.max(0, ...lobs.map((lob) => lob.sort_order)) + 1
                    }
                    onClose={() => setEditing(null)}
                />
            )}
            {mapping && (
                <MappingDialog
                    mapping={mapping}
                    lobs={lobs}
                    onClose={() => setMapping(null)}
                />
            )}
            <AlertDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Hapus LOB {deleting?.name}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            LOB ini hilang dari semua halaman dashboard.
                            Tindakan ini tidak bisa dibatalkan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() =>
                                deleting &&
                                router.delete(destroyLob.url(deleting.id), {
                                    preserveScroll: true,
                                })
                            }
                        >
                            Hapus LOB
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

function UnmappedTable({
    unmapped,
    lobs,
}: {
    unmapped: Unmapped[];
    lobs: Lob[];
}) {
    const [search, setSearch] = useState('');
    const [year, setYear] = useState('');
    const [choices, setChoices] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState<string | null>(null);

    if (unmapped.length === 0) {
        return (
            <EmptyState
                icon={CircleCheck}
                title="Semua LOB sudah dipetakan"
                description="Tidak ada nama LOB baru di data Excel yang aktif."
            />
        );
    }

    const rows = unmapped.filter(
        (item) =>
            item.name.toLowerCase().includes(search.toLowerCase()) &&
            (year === '' || item.years.includes(Number(year))),
    );
    const years = [...new Set(unmapped.flatMap((item) => item.years))].sort(
        (a, b) => a - b,
    );

    const save = (item: Unmapped) =>
        router.post(
            store.url(),
            { source_value: item.name, lob_id: choices[item.name] },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setSaving(item.name),
                onFinish: () => setSaving(null),
                onError: reportFormErrors,
            },
        );

    const columns: DataTableColumn<Unmapped>[] = [
        {
            id: 'name',
            header: 'Nama di Excel',
            cell: (item) => <span className="font-semibold">{item.name}</span>,
            sortValue: (item) => item.name,
        },
        {
            id: 'rows',
            header: 'Jumlah baris',
            align: 'right',
            cell: (item) => formatNumber(item.rows),
            sortValue: (item) => item.rows,
        },
        {
            id: 'lob',
            header: 'Petakan ke',
            cell: (item) => (
                <LobSelect
                    lobs={lobs}
                    value={choices[item.name] ?? ''}
                    onChange={(value) =>
                        setChoices((current) => ({
                            ...current,
                            [item.name]: value,
                        }))
                    }
                />
            ),
        },
        {
            id: 'action',
            header: 'Aksi',
            align: 'right',
            cell: (item) => (
                <Button
                    size="sm"
                    disabled={!choices[item.name] || saving !== null}
                    onClick={() => save(item)}
                >
                    {saving === item.name && <Spinner />}
                    Simpan
                </Button>
            ),
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <Alert className="bg-warning-soft text-warning">
                <TriangleAlert />
                <AlertDescription className="text-warning">
                    {unmapped.length} nama LOB di Excel belum dikenal. TAD-nya
                    sudah dihitung di Corporate, tetapi belum masuk LOB mana
                    pun.
                </AlertDescription>
            </Alert>
            <DataTable
                data={rows}
                columns={columns}
                rowKey={(item) => item.name}
                search={{
                    placeholder: 'Cari nama di Excel',
                    value: search,
                    onChange: setSearch,
                }}
                filters={
                    <FilterSelect
                        label="Semua tahun"
                        value={year}
                        onChange={setYear}
                        options={years.map((value) => ({
                            value: String(value),
                            label: String(value),
                        }))}
                    />
                }
                activeFilters={
                    year === ''
                        ? []
                        : [
                              {
                                  label: `Tahun: ${year}`,
                                  onRemove: () => setYear(''),
                              },
                          ]
                }
                onClearFilters={() => {
                    setYear('');
                    setSearch('');
                }}
            />
        </div>
    );
}

function MappingTable({
    mappings,
    lobs,
    onEdit,
}: {
    mappings: Mapping[];
    lobs: Lob[];
    onEdit: (mapping: Mapping) => void;
}) {
    const [search, setSearch] = useState('');
    const [sheet, setSheet] = useState('');
    const [metric, setMetric] = useState('');
    const [lob, setLob] = useState('');

    const rows = mappings.filter(
        (item) =>
            item.source_value.toLowerCase().includes(search.toLowerCase()) &&
            (sheet === '' || item.sheet === sheet) &&
            (metric === '' || item.metric === metric) &&
            (lob === '' || String(item.lob_id) === lob),
    );

    const active: ActiveFilter[] = [];

    if (sheet !== '') {
        active.push({
            label: `Sheet: ${SHEETS[sheet as Mapping['sheet']]}`,
            onRemove: () => setSheet(''),
        });
    }

    if (metric !== '') {
        active.push({
            label: `Indikator: ${METRICS[metric]}`,
            onRemove: () => setMetric(''),
        });
    }

    if (lob !== '') {
        active.push({
            label: `LOB: ${lobs.find((item) => String(item.id) === lob)?.name ?? '-'}`,
            onRemove: () => setLob(''),
        });
    }

    const columns: DataTableColumn<Mapping>[] = [
        {
            id: 'source_value',
            header: 'Nama di Excel',
            cell: (item) => item.source_value,
            sortValue: (item) => item.source_value,
        },
        {
            id: 'sheet',
            header: 'Sheet',
            cell: (item) => <Badge variant="muted">{SHEETS[item.sheet]}</Badge>,
        },
        {
            id: 'metric',
            header: 'Indikator',
            cell: (item) => METRICS[item.metric],
        },
        {
            id: 'lob',
            header: 'LOB',
            cell: (item) => <LobName {...item.lob} />,
            sortValue: (item) => item.lob.name,
        },
        {
            id: 'action',
            header: 'Aksi',
            align: 'right',
            cell: (item) => (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(item)}
                >
                    <Pencil /> Ubah
                </Button>
            ),
        },
    ];

    return (
        <DataTable
            data={rows}
            columns={columns}
            rowKey={(item) => item.id}
            search={{
                placeholder: 'Cari nama di Excel',
                value: search,
                onChange: setSearch,
            }}
            filters={
                <>
                    <FilterSelect
                        label="Semua sheet"
                        value={sheet}
                        onChange={setSheet}
                        options={Object.entries(SHEETS).map(
                            ([value, label]) => ({ value, label }),
                        )}
                    />
                    <FilterSelect
                        label="Semua indikator"
                        value={metric}
                        onChange={setMetric}
                        options={Object.entries(METRICS).map(
                            ([value, label]) => ({ value, label }),
                        )}
                    />
                    <FilterSelect
                        label="Semua LOB"
                        value={lob}
                        onChange={setLob}
                        options={lobs.map((item) => ({
                            value: String(item.id),
                            label: item.name,
                        }))}
                    />
                </>
            }
            activeFilters={active}
            onClearFilters={() => {
                setSearch('');
                setSheet('');
                setMetric('');
                setLob('');
            }}
        />
    );
}

function LobTable({
    lobs,
    onEdit,
    onDelete,
}: {
    lobs: Lob[];
    onEdit: (lob: Lob) => void;
    onDelete: (lob: Lob) => void;
}) {
    const [search, setSearch] = useState('');
    const [state, setState] = useState('');
    const rows = lobs.filter(
        (lob) =>
            `${lob.code} ${lob.name}`
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            (state === '' || (state === 'mapped') === lob.mappings_count > 0),
    );

    const columns: DataTableColumn<Lob>[] = [
        {
            id: 'code',
            header: 'Kode',
            cell: (lob) => lob.code,
            sortValue: (lob) => lob.code,
        },
        {
            id: 'name',
            header: 'Nama',
            cell: (lob) => <span className="font-semibold">{lob.name}</span>,
            sortValue: (lob) => lob.name,
        },
        {
            id: 'color',
            header: 'Warna',
            cell: (lob) => (
                <span
                    className="block size-5 rounded-[6px]"
                    style={{ background: `var(--${lob.color})` }}
                />
            ),
        },
        {
            id: 'sort_order',
            header: 'Urutan',
            align: 'right',
            cell: (lob) => lob.sort_order,
            sortValue: (lob) => lob.sort_order,
        },
        {
            id: 'mappings',
            header: 'Mapping',
            cell: (lob) => (
                <Badge variant={lob.mappings_count > 0 ? 'success' : 'muted'}>
                    {lob.mappings_count > 0
                        ? `${lob.mappings_count} nama`
                        : 'Belum ada'}
                </Badge>
            ),
        },
        {
            id: 'action',
            header: 'Aksi',
            align: 'right',
            cell: (lob) => (
                <span className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(lob)}
                    >
                        <Pencil /> Ubah
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-9"
                        aria-label={`Hapus ${lob.name}`}
                        title={
                            lob.mappings_count > 0
                                ? 'LOB yang masih punya mapping tidak bisa dihapus'
                                : undefined
                        }
                        disabled={lob.mappings_count > 0}
                        onClick={() => onDelete(lob)}
                    >
                        <Trash2 />
                    </Button>
                </span>
            ),
        },
    ];

    return (
        <DataTable
            data={rows}
            columns={columns}
            rowKey={(lob) => lob.id}
            initialSort={{ id: 'sort_order', desc: false }}
            search={{
                placeholder: 'Cari kode atau nama LOB',
                value: search,
                onChange: setSearch,
            }}
            filters={
                <FilterSelect
                    label="Semua mapping"
                    value={state}
                    onChange={setState}
                    options={[
                        { value: 'mapped', label: 'Punya mapping' },
                        { value: 'unmapped', label: 'Belum punya mapping' },
                    ]}
                />
            }
            activeFilters={
                state === ''
                    ? []
                    : [
                          {
                              label:
                                  state === 'mapped'
                                      ? 'Punya mapping'
                                      : 'Belum punya mapping',
                              onRemove: () => setState(''),
                          },
                      ]
            }
            onClearFilters={() => {
                setSearch('');
                setState('');
            }}
        />
    );
}

function LobDialog({
    lob,
    nextOrder,
    onClose,
}: {
    lob: Lob | null;
    nextOrder: number;
    onClose: () => void;
}) {
    const form = useForm({
        code: lob?.code ?? '',
        name: lob?.name ?? '',
        color: lob?.color ?? 'chart-1',
        sort_order: String(lob?.sort_order ?? nextOrder),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(lob ? updateLob(lob.id) : storeLob(), {
            preserveScroll: true,
            onSuccess: onClose,
            onError: reportFormErrors,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {lob ? `Ubah LOB ${lob.name}` : 'Tambah LOB'}
                    </DialogTitle>
                    <DialogDescription>
                        Kode dipakai untuk mencocokkan nama dari Excel dan tidak
                        bisa diubah setelah disimpan.
                    </DialogDescription>
                </DialogHeader>
                <form
                    noValidate
                    onSubmit={submit}
                    className="flex flex-col gap-6"
                >
                    <FieldGroup>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <TextField
                                id="code"
                                label="Kode"
                                placeholder="Contoh: JAGOTI"
                                required={!lob}
                                disabled={lob !== null || form.processing}
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData('code', event.target.value)
                                }
                                error={form.errors.code}
                            />
                            <TextField
                                id="name"
                                label="Nama"
                                placeholder="Contoh: JAGOTI"
                                required
                                disabled={form.processing}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                error={form.errors.name}
                            />
                        </div>
                        <FormField
                            id="color"
                            label="Warna"
                            required
                            error={form.errors.color}
                        >
                            <ToggleGroup
                                id="color"
                                type="single"
                                aria-label="Warna"
                                className="w-full flex-wrap justify-between rounded-2xl"
                                value={form.data.color}
                                onValueChange={(value: string) =>
                                    value && form.setData('color', value)
                                }
                            >
                                {Array.from(
                                    { length: 8 },
                                    (_, number) => `chart-${number + 1}`,
                                ).map((color, number) => (
                                    <ToggleGroupItem
                                        key={color}
                                        value={color}
                                        aria-label={`Warna ${number + 1}`}
                                        className="px-2"
                                    >
                                        <span
                                            className="size-5 rounded-full ring-2 ring-card"
                                            style={{
                                                background: `var(--${color})`,
                                            }}
                                        />
                                    </ToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </FormField>
                        <TextField
                            id="sort_order"
                            label="Urutan"
                            type="number"
                            min={1}
                            placeholder="Contoh: 8"
                            required
                            disabled={form.processing}
                            value={form.data.sort_order}
                            onChange={(event) =>
                                form.setData('sort_order', event.target.value)
                            }
                            error={form.errors.sort_order}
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
                            {lob ? 'Simpan perubahan' : 'Tambah LOB'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function MappingDialog({
    mapping,
    lobs,
    onClose,
}: {
    mapping: Mapping;
    lobs: Lob[];
    onClose: () => void;
}) {
    const form = useForm({ lob_id: String(mapping.lob_id) });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(update(mapping.id), {
            preserveScroll: true,
            onSuccess: onClose,
            onError: reportFormErrors,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Ubah mapping</DialogTitle>
                    <DialogDescription>
                        {mapping.source_value} dari sheet{' '}
                        {SHEETS[mapping.sheet]}.
                    </DialogDescription>
                </DialogHeader>
                <form
                    noValidate
                    onSubmit={submit}
                    className="flex flex-col gap-6"
                >
                    <FormField
                        id="lob_id"
                        label="LOB"
                        required
                        error={form.errors.lob_id}
                    >
                        <LobSelect
                            id="lob_id"
                            lobs={lobs}
                            value={form.data.lob_id}
                            onChange={(value) => form.setData('lob_id', value)}
                            invalid={Boolean(form.errors.lob_id)}
                        />
                    </FormField>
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
                            Simpan perubahan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
