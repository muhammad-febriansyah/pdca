import {
    columnVisibilityFeature,
    createPaginatedRowModel,
    createSortedRowModel,
    rowPaginationFeature,
    rowSortingFeature,
    tableFeatures,
    useTable,
} from '@tanstack/react-table';
import type {
    ColumnDef,
    ColumnVisibilityState,
    PaginationState,
    SortingState,
} from '@tanstack/react-table';
import {
    ArrowDown,
    ArrowUp,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsUpDown,
    Columns3,
    FilterX,
    Search,
    SearchX,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types/table';

const features = tableFeatures({
    columnVisibilityFeature,
    rowPaginationFeature,
    rowSortingFeature,
    paginatedRowModel: createPaginatedRowModel(),
    sortedRowModel: createSortedRowModel(),
});

type SortValue = string | number | null;

export type DataTableColumn<T> = {
    id: string;
    header: string;
    cell: (row: T) => ReactNode;
    /** Makes the column sortable. Server tables sort by the column id. */
    sortValue?: (row: T) => SortValue;
    align?: 'left' | 'right' | 'center';
    canHide?: boolean;
};

export type ActiveFilter = { label: string; onRemove: () => void };

type Props<T> = {
    columns: DataTableColumn<T>[];
    rowKey: (row: T) => string | number;
    search: {
        placeholder: string;
        value: string;
        onChange: (value: string) => void;
    };
    filters: ReactNode;
    activeFilters: ActiveFilter[];
    onClearFilters: () => void;
    actions?: ReactNode;
    dense?: boolean;
    empty?: { title: string; description: string; action?: ReactNode };
} & (
    | {
          data: T[];
          server?: undefined;
          initialSort?: { id: string; desc: boolean };
      }
    | {
          data: Paginated<T>;
          server: {
              sort: string;
              direction: 'asc' | 'desc';
              isLoading: boolean;
              onSort: (sort: string, direction: 'asc' | 'desc') => void;
              onPage: (page: number) => void;
              onPerPage: (perPage: number) => void;
          };
      }
);

const PAGE_SIZES = [10, 25, 50, 100];

function compare(a: SortValue, b: SortValue): number {
    if (a === null || b === null) {
        return a === b ? 0 : a === null ? -1 : 1;
    }

    return typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a).localeCompare(String(b), 'id', { numeric: true });
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

export function DataTable<T extends object>(props: Props<T>) {
    const {
        columns,
        rowKey,
        search,
        filters,
        activeFilters,
        onClearFilters,
        actions,
        dense = false,
        empty,
    } = props;
    const server = props.server;
    const rows = Array.isArray(props.data) ? props.data : props.data.data;

    const [sorting, setSorting] = useState<SortingState>(
        !server && 'initialSort' in props && props.initialSort
            ? [props.initialSort]
            : [],
    );
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [visibility, setVisibility] = useState<ColumnVisibilityState>({});

    const definitions: ColumnDef<typeof features, T>[] = columns.map(
        (column) => ({
            id: column.id,
            accessorFn: (row: T) => column.sortValue?.(row) ?? null,
            header: column.header,
            enableSorting: column.sortValue !== undefined,
            enableHiding: column.canHide ?? false,
            sortFn: (a, b) =>
                compare(
                    column.sortValue?.(a.original) ?? null,
                    column.sortValue?.(b.original) ?? null,
                ),
        }),
    );

    const table = useTable({
        features,
        data: rows,
        columns: definitions,
        getRowId: (row) => String(rowKey(row)),
        manualPagination: server !== undefined,
        manualSorting: server !== undefined,
        autoResetPageIndex: false,
        state: { sorting, pagination, columnVisibility: visibility },
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
        onColumnVisibilityChange: setVisibility,
    });

    const paginated = Array.isArray(props.data) ? null : props.data;
    const total = paginated ? paginated.total : rows.length;
    const perPage = paginated ? paginated.per_page : pagination.pageSize;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const page = paginated
        ? paginated.current_page
        : Math.min(pagination.pageIndex + 1, lastPage);
    const firstNumber = (page - 1) * perPage + 1;

    // A filter can leave fewer pages than the one being viewed.
    useEffect(() => {
        if (!paginated && pagination.pageIndex > lastPage - 1) {
            setPagination((current) => ({
                ...current,
                pageIndex: lastPage - 1,
            }));
        }
    }, [paginated, pagination.pageIndex, lastPage]);

    const visible = columns.filter((column) => visibility[column.id] !== false);
    const hideable = columns.filter((column) => column.canHide);
    const byId = new Map(rows.map((row) => [String(rowKey(row)), row]));
    const shownIds = table.getRowModel().rows.map((row) => row.id);
    const sorted = server
        ? { id: server.sort, desc: server.direction === 'desc' }
        : sorting[0];

    const toggleSort = (id: string) => {
        const isDescending = sorted?.id === id && !sorted.desc;

        if (server) {
            server.onSort(id, isDescending ? 'desc' : 'asc');
        } else {
            setSorting([{ id, desc: isDescending }]);
        }
    };

    const goTo = (next: number) => {
        if (server) {
            server.onPage(next);
        } else {
            setPagination((current) => ({ ...current, pageIndex: next - 1 }));
        }
    };

    const isFiltered = activeFilters.length > 0 || search.value !== '';
    const firstPage = Math.max(1, Math.min(page - 1, lastPage - 2));
    const pages = Array.from(
        { length: Math.min(3, lastPage) },
        (_, index) => firstPage + index,
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
                <SearchField {...search} />
                {filters}
                <div className="ml-auto flex flex-wrap items-center gap-2.5 max-md:ml-0">
                    {server?.isLoading && <Spinner className="text-primary" />}
                    {hideable.length > 0 && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm">
                                    <Columns3 /> Kolom
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                className="max-h-80 overflow-y-auto"
                            >
                                <DropdownMenuGroup>
                                    {hideable.map((column) => (
                                        <DropdownMenuCheckboxItem
                                            key={column.id}
                                            checked={
                                                visibility[column.id] !== false
                                            }
                                            onCheckedChange={(checked) =>
                                                setVisibility((current) => ({
                                                    ...current,
                                                    [column.id]: checked,
                                                }))
                                            }
                                            onSelect={(event) =>
                                                event.preventDefault()
                                            }
                                        >
                                            {column.header}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                    {actions}
                </div>
            </div>

            {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Filter:</span>
                    {activeFilters.map((filter) => (
                        <Badge key={filter.label} variant="info" asChild>
                            <button
                                type="button"
                                className="cursor-pointer"
                                onClick={filter.onRemove}
                                aria-label={`Hapus filter ${filter.label}`}
                            >
                                {filter.label}
                                <X />
                            </button>
                        </Badge>
                    ))}
                    <Button
                        variant="link"
                        size="sm"
                        className="h-6 px-1 text-xs"
                        onClick={onClearFilters}
                    >
                        <X /> Hapus semua
                    </Button>
                </div>
            )}

            {shownIds.length === 0 && total > 0 ? (
                <EmptyState
                    icon={SearchX}
                    title="Halaman ini kosong"
                    description={`Data hanya sampai halaman ${formatNumber(lastPage)}.`}
                    action={
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => goTo(1)}
                        >
                            <ChevronsLeft /> Ke halaman pertama
                        </Button>
                    }
                />
            ) : shownIds.length === 0 ? (
                <EmptyState
                    icon={SearchX}
                    title={
                        isFiltered
                            ? 'Tidak ada data yang cocok'
                            : (empty?.title ?? 'Belum ada data')
                    }
                    description={
                        isFiltered
                            ? 'Ubah kata kunci atau filter.'
                            : (empty?.description ??
                              'Data akan tampil di sini.')
                    }
                    action={
                        isFiltered ? (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={onClearFilters}
                            >
                                <FilterX /> Hapus filter
                            </Button>
                        ) : (
                            empty?.action
                        )
                    }
                />
            ) : (
                <div
                    className={cn(
                        'transition-opacity',
                        server?.isLoading && 'opacity-50',
                    )}
                >
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-14 text-center">
                                    No
                                </TableHead>
                                {visible.map((column) => {
                                    const isSorted = sorted?.id === column.id;

                                    return (
                                        <TableHead
                                            key={column.id}
                                            className={
                                                ALIGN[column.align ?? 'left']
                                            }
                                            aria-sort={
                                                isSorted
                                                    ? sorted.desc
                                                        ? 'descending'
                                                        : 'ascending'
                                                    : undefined
                                            }
                                        >
                                            {column.sortValue ? (
                                                <button
                                                    type="button"
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3"
                                                    onClick={() =>
                                                        toggleSort(column.id)
                                                    }
                                                >
                                                    {column.header}
                                                    {isSorted ? (
                                                        sorted.desc ? (
                                                            <ArrowDown />
                                                        ) : (
                                                            <ArrowUp />
                                                        )
                                                    ) : (
                                                        <ChevronsUpDown />
                                                    )}
                                                </button>
                                            ) : (
                                                column.header
                                            )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {shownIds.map((id, index) => {
                                const row = byId.get(id);

                                return row === undefined ? null : (
                                    <TableRow key={id}>
                                        <TableCell
                                            className={cn(
                                                'text-center text-muted-foreground',
                                                dense && 'h-10',
                                            )}
                                        >
                                            {formatNumber(firstNumber + index)}
                                        </TableCell>
                                        {visible.map((column) => (
                                            <TableCell
                                                key={column.id}
                                                className={cn(
                                                    ALIGN[
                                                        column.align ?? 'left'
                                                    ],
                                                    dense && 'h-10',
                                                )}
                                            >
                                                {column.cell(row)}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            {shownIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-3">
                        <span>
                            {formatNumber(firstNumber)}–
                            {formatNumber(firstNumber + shownIds.length - 1)}{' '}
                            dari {formatNumber(total)}
                        </span>
                        <Select
                            value={String(perPage)}
                            onValueChange={(value) =>
                                server
                                    ? server.onPerPage(Number(value))
                                    : setPagination({
                                          pageIndex: 0,
                                          pageSize: Number(value),
                                      })
                            }
                        >
                            <SelectTrigger
                                size="sm"
                                aria-label="Baris per halaman"
                            >
                                <SelectValue placeholder="Baris per halaman" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {PAGE_SIZES.map((size) => (
                                        <SelectItem
                                            key={size}
                                            value={String(size)}
                                        >
                                            {size} per halaman
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <nav
                        aria-label="Halaman tabel"
                        className="flex items-center gap-1"
                    >
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-9"
                            aria-label="Halaman sebelumnya"
                            disabled={page <= 1}
                            onClick={() => goTo(page - 1)}
                        >
                            <ChevronLeft />
                        </Button>
                        {pages.map((number) => (
                            <Button
                                key={number}
                                variant={number === page ? 'default' : 'ghost'}
                                size="sm"
                                className="min-w-9 px-2"
                                aria-current={
                                    number === page ? 'page' : undefined
                                }
                                onClick={() => goTo(number)}
                            >
                                {formatNumber(number)}
                            </Button>
                        ))}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-9"
                            aria-label="Halaman berikutnya"
                            disabled={page >= lastPage}
                            onClick={() => goTo(page + 1)}
                        >
                            <ChevronRight />
                        </Button>
                    </nav>
                </div>
            )}
        </div>
    );
}

function SearchField({
    placeholder,
    value,
    onChange,
}: {
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const [text, setText] = useState(value);
    const [lastValue, setLastValue] = useState(value);
    const [sent, setSent] = useState(value);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const latest = useRef(onChange);

    // Follow changes made elsewhere, such as "clear all filters", but never
    // overwrite what is being typed with the answer to an earlier keyword.
    if (value !== lastValue) {
        setLastValue(value);

        if (value.trim() !== sent.trim()) {
            setSent(value);
            setText(value);
        }
    }

    useEffect(() => {
        latest.current = onChange;
    });

    useEffect(() => () => clearTimeout(timer.current), []);

    return (
        <InputGroup className="h-9 w-full md:w-80">
            <InputGroupAddon>
                <Search />
            </InputGroupAddon>
            <InputGroupInput
                type="search"
                placeholder={placeholder}
                aria-label={placeholder}
                value={text}
                onChange={(event) => {
                    const next = event.target.value;
                    setText(next);
                    clearTimeout(timer.current);
                    timer.current = setTimeout(() => {
                        setSent(next);
                        latest.current(next);
                    }, 300);
                }}
            />
        </InputGroup>
    );
}
