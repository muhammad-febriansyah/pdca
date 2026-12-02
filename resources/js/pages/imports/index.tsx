import { Deferred, router, useForm, usePoll } from '@inertiajs/react';
import { FileText, Info, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import type { ActiveFilter, DataTableColumn } from '@/components/data-table';
import { DateRangePicker, formatRange } from '@/components/date-range-picker';
import { FileUpload } from '@/components/file-upload';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import { TableSkeleton } from '@/components/report-skeleton';
import { SectionCard } from '@/components/section-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    Attachment,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
} from '@/components/ui/attachment';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { useTableQuery } from '@/hooks/use-table-query';
import { formatDateTime, formatNumber } from '@/lib/format';
import { dashboard } from '@/routes';
import { index, store } from '@/routes/imports';
import type { Paginated, TableFilters } from '@/types/table';

type Status = 'pending' | 'processing' | 'active' | 'superseded' | 'failed';
type ImportRow = {
    id: number;
    name: string;
    uploader: string;
    status: Status;
    progress: number;
    rowCount: number;
    issueCount: number;
    createdAt: string | null;
};
type Issue = {
    id: number;
    level: 'error' | 'warning';
    sheet: string;
    row: number | null;
    column: string | null;
    message: string;
};
type Report = { id: number; name: string; issues: Issue[] };
type Props = {
    imports?: Paginated<ImportRow>;
    filters: TableFilters;
    uploaders: { id: number; name: string }[];
    running: ImportRow | null;
    report?: Report | null;
};

const STATUS: Record<
    Status,
    { label: string; variant: 'info' | 'success' | 'muted' | 'danger' }
> = {
    pending: { label: 'Menunggu', variant: 'info' },
    processing: { label: 'Diproses', variant: 'info' },
    active: { label: 'Aktif', variant: 'success' },
    superseded: { label: 'Digantikan', variant: 'muted' },
    failed: { label: 'Gagal', variant: 'danger' },
};

export default function Imports({
    imports,
    filters,
    uploaders,
    running,
    report,
}: Props) {
    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { title: 'Dashboard', href: dashboard() },
                    { title: 'Data', href: index() },
                ]}
                title="Import Data"
                description="Upload file Excel untuk memperbarui isi dashboard."
            />
            <SectionCard
                title="Upload file"
                description="Import baru mengganti semua data lama."
            >
                {running ? (
                    <RunningImport
                        key={running.id}
                        running={running}
                        latest={imports?.data[0]}
                    />
                ) : (
                    <UploadForm />
                )}
            </SectionCard>
            <SectionCard title="Riwayat import">
                <Deferred data="imports" fallback={<TableSkeleton rows={5} />}>
                    {imports ? (
                        <History
                            imports={imports}
                            filters={filters}
                            uploaders={uploaders}
                        />
                    ) : (
                        <TableSkeleton rows={5} />
                    )}
                </Deferred>
            </SectionCard>
            {report && <ReportDialog key={report.id} report={report} />}
        </>
    );
}

function UploadForm() {
    const form = useForm<{ file: File | null }>({ file: null });

    const submit = () =>
        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => form.reset(),
            onError: (errors) =>
                toast.error(errors.file ?? 'Upload gagal.', {
                    id: 'form-errors',
                    duration: 8000,
                }),
        });

    return (
        <div className="flex flex-col gap-4">
            <FileUpload
                variant="dropzone"
                accept={['.xlsx']}
                maxSize={50 * 1024 * 1024}
                placeholder="Seret file .xlsx ke sini atau pilih file"
                hint="Format .xlsx, maksimal 50 MB. Berisi sheet MASTER FINANCE dan MASTER CLOSING TAD."
                file={form.data.file}
                onChange={(file) => {
                    form.clearErrors();
                    form.setData('file', file);
                }}
                error={form.errors.file}
                progress={
                    form.processing
                        ? Math.round(form.progress?.percentage ?? 0)
                        : null
                }
                disabled={form.processing}
            />
            {form.data.file && (
                <div className="flex justify-end gap-3">
                    {form.processing ? (
                        <Button
                            variant="secondary"
                            onClick={() => form.cancel()}
                        >
                            <X /> Batal upload
                        </Button>
                    ) : (
                        <Button
                            variant="secondary"
                            onClick={() => form.reset()}
                        >
                            <X /> Batal
                        </Button>
                    )}
                    <Button onClick={submit} disabled={form.processing}>
                        {form.processing ? <Spinner /> : <Upload />}
                        Import data
                    </Button>
                </div>
            )}
        </div>
    );
}

function stage(progress: number): string {
    if (progress < 1) {
        return 'Menunggu giliran';
    }

    if (progress < 10) {
        return 'Membaca Master Finance';
    }

    return progress < 95
        ? 'Membaca Master Closing TAD'
        : 'Memeriksa dan mengaktifkan data';
}

function RunningImport({
    running,
    latest,
}: {
    running: ImportRow;
    latest?: ImportRow;
}) {
    const id = useRef(running.id);

    usePoll(2000, {
        only: ['running', 'imports', 'unmappedLobCount', 'notifications'],
    });

    // When polling shows no import running any more, this card unmounts: tell the user how it ended.
    const last = useRef(latest);

    useEffect(() => {
        last.current = latest;
    }, [latest]);

    useEffect(() => {
        const importId = id.current;

        return () => {
            router.reload({
                only: ['imports', 'unmappedLobCount', 'notifications'],
                onSuccess: (page) => {
                    const rows =
                        (page.props as unknown as Props).imports?.data ?? [];
                    const done = rows.find((row) => row.id === importId);

                    if (done?.status === 'active') {
                        toast.success(
                            `Import selesai: ${formatNumber(done.rowCount)} baris`,
                        );

                        const unmapped = page.props.unmappedLobCount;

                        if (unmapped > 0) {
                            toast.warning(
                                `${unmapped} LOB belum dipetakan. Buka Mapping LOB untuk memetakannya.`,
                                { duration: 8000 },
                            );
                        }
                    } else if (done?.status === 'failed') {
                        toast.error(
                            'Import gagal. Data dashboard tidak berubah.',
                            { duration: 8000 },
                        );
                    }
                },
            });
        };
    }, []);

    return (
        <div className="flex flex-col gap-4">
            <Attachment state="processing" className="w-full">
                <AttachmentMedia className="size-12 bg-accent text-primary">
                    <Spinner className="size-5" />
                </AttachmentMedia>
                <AttachmentContent>
                    <AttachmentTitle>{running.name}</AttachmentTitle>
                    <AttachmentDescription>
                        {stage(running.progress)} · {running.progress}%
                    </AttachmentDescription>
                    <Progress
                        className="mt-2"
                        value={running.progress}
                        aria-label="Progress import"
                    />
                </AttachmentContent>
            </Attachment>
            <Alert className="bg-accent">
                <Info />
                <AlertDescription className="text-foreground">
                    Dashboard tetap memakai data lama sampai import selesai.
                    Halaman ini boleh ditutup.
                </AlertDescription>
            </Alert>
        </div>
    );
}

function History({
    imports,
    filters,
    uploaders,
}: {
    imports: Paginated<ImportRow>;
    filters: TableFilters;
    uploaders: Props['uploaders'];
}) {
    const query = useTableQuery(filters, ['imports', 'filters']);
    const [loadingId, setLoadingId] = useState<number | null>(null);
    const value = (key: string) => String(filters[key] ?? '');

    const openReport = (id: number) =>
        router.reload({
            only: ['report'],
            data: { report: id },
            onStart: () => setLoadingId(id),
            onFinish: () => setLoadingId(null),
        });

    const columns: DataTableColumn<ImportRow>[] = [
        {
            id: 'original_name',
            header: 'File',
            cell: (row) => (
                <span
                    className="block max-w-72 truncate font-semibold"
                    title={row.name}
                >
                    {row.name}
                </span>
            ),
            sortValue: () => null,
        },
        { id: 'uploader', header: 'Pengunggah', cell: (row) => row.uploader },
        {
            id: 'created_at',
            header: 'Tanggal upload',
            cell: (row) => formatDateTime(row.createdAt),
            sortValue: () => null,
        },
        {
            id: 'rows',
            header: 'Baris',
            align: 'right',
            cell: (row) => formatNumber(row.rowCount),
        },
        {
            id: 'status',
            header: 'Status',
            cell: (row) => (
                <Badge variant={STATUS[row.status].variant}>
                    {STATUS[row.status].label}
                </Badge>
            ),
        },
        {
            id: 'report',
            header: 'Laporan',
            cell: (row) =>
                row.issueCount > 0 ? (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={loadingId === row.id}
                        onClick={() => openReport(row.id)}
                    >
                        {loadingId === row.id ? <Spinner /> : <FileText />}
                        {row.status === 'failed'
                            ? 'Lihat error'
                            : `${row.issueCount} catatan`}
                    </Button>
                ) : (
                    <span className="text-muted-foreground">—</span>
                ),
        },
    ];

    const active: ActiveFilter[] = [];

    if (value('status') !== '') {
        active.push({
            label: `Status: ${STATUS[value('status') as Status]?.label ?? value('status')}`,
            onRemove: () => query.set({ status: '' }),
        });
    }

    if (value('user') !== '') {
        active.push({
            label: `Pengunggah: ${uploaders.find((user) => String(user.id) === value('user'))?.name ?? '-'}`,
            onRemove: () => query.set({ user: '' }),
        });
    }

    if (value('from') !== '' || value('to') !== '') {
        active.push({
            label: `Tanggal: ${formatRange(value('from'), value('to'))}`,
            onRemove: () => query.set({ from: '', to: '' }),
        });
    }

    return (
        <DataTable
            data={imports}
            server={query.server}
            columns={columns}
            rowKey={(row) => row.id}
            search={{
                placeholder: 'Cari nama file',
                value: filters.search,
                onChange: (search) => query.set({ search }),
            }}
            filters={
                <>
                    <FilterSelect
                        label="Semua status"
                        value={value('status')}
                        options={Object.entries(STATUS).map(
                            ([key, status]) => ({
                                value: key,
                                label: status.label,
                            }),
                        )}
                        onChange={(status) => query.set({ status })}
                    />
                    <FilterSelect
                        label="Semua pengunggah"
                        value={value('user')}
                        options={uploaders.map((user) => ({
                            value: String(user.id),
                            label: user.name,
                        }))}
                        onChange={(user) => query.set({ user })}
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
                query.set({
                    search: '',
                    status: '',
                    user: '',
                    from: '',
                    to: '',
                })
            }
            empty={{
                title: 'Belum pernah import',
                description: 'Upload file Excel di atas untuk memulai.',
            }}
        />
    );
}

function ReportDialog({ report }: { report: Report }) {
    const [isOpen, setIsOpen] = useState(true);
    const [search, setSearch] = useState('');
    const [level, setLevel] = useState('');
    const [sheet, setSheet] = useState('');
    const keyword = search.toLowerCase();
    const hasErrors = report.issues.some((issue) => issue.level === 'error');
    const rows = report.issues.filter(
        (issue) =>
            (level === '' || issue.level === level) &&
            (sheet === '' || issue.sheet === sheet) &&
            issue.message.toLowerCase().includes(keyword),
    );

    const columns: DataTableColumn<Issue>[] = [
        {
            id: 'level',
            header: 'Level',
            cell: (issue) => (
                <Badge variant={issue.level === 'error' ? 'danger' : 'warning'}>
                    {issue.level === 'error' ? 'Error' : 'Peringatan'}
                </Badge>
            ),
        },
        { id: 'sheet', header: 'Sheet', cell: (issue) => issue.sheet },
        {
            id: 'row',
            header: 'Baris',
            align: 'right',
            cell: (issue) => formatNumber(issue.row),
            sortValue: (issue) => issue.row,
        },
        {
            id: 'message',
            header: 'Pesan',
            cell: (issue) => (
                <span className="block min-w-72 whitespace-normal">
                    {issue.message}
                </span>
            ),
        },
    ];

    const active: ActiveFilter[] = [];

    if (level !== '') {
        active.push({
            label: `Level: ${level === 'error' ? 'Error' : 'Peringatan'}`,
            onRemove: () => setLevel(''),
        });
    }

    if (sheet !== '') {
        active.push({ label: `Sheet: ${sheet}`, onRemove: () => setSheet('') });
    }

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                setIsOpen(open);

                if (!open) {
                    const url = new URL(window.location.href);
                    url.searchParams.delete('report');

                    router.replace({
                        url: url.pathname + url.search,
                        props: (props) => ({ ...props, report: null }),
                        preserveScroll: true,
                        preserveState: true,
                    });
                }
            }}
        >
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Laporan import</DialogTitle>
                    <DialogDescription>
                        {report.name}.{' '}
                        {hasErrors
                            ? 'Data dashboard tidak berubah.'
                            : 'Data berhasil dipakai, dengan catatan berikut.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="min-w-0">
                    <DataTable
                        dense
                        data={rows}
                        columns={columns}
                        rowKey={(issue) => issue.id}
                        search={{
                            placeholder: 'Cari pesan',
                            value: search,
                            onChange: setSearch,
                        }}
                        filters={
                            <>
                                <FilterSelect
                                    label="Semua level"
                                    value={level}
                                    onChange={setLevel}
                                    options={[
                                        { value: 'error', label: 'Error' },
                                        {
                                            value: 'warning',
                                            label: 'Peringatan',
                                        },
                                    ]}
                                />
                                <FilterSelect
                                    label="Semua sheet"
                                    value={sheet}
                                    onChange={setSheet}
                                    options={[
                                        ...new Set(
                                            report.issues.map(
                                                (issue) => issue.sheet,
                                            ),
                                        ),
                                    ].map((name) => ({
                                        value: name,
                                        label: name,
                                    }))}
                                />
                            </>
                        }
                        activeFilters={active}
                        onClearFilters={() => {
                            setSearch('');
                            setLevel('');
                            setSheet('');
                        }}
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
}
