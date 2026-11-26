import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button, IconButton } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";
import styles from "./DataTable.module.css";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Right-aligned, in the number font. Not searched as text. */
    numeric?: boolean;
    /** Left out of the search box's matching. */
    search?: boolean;
  }
}

interface Props<T> {
  data: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  /** "organization", "organizations" */
  noun: [string, string];
  initialSort: { id: string; desc?: boolean };
  rowHref: (row: T) => string;
  rowLabel: (row: T) => string;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onAdd?: () => void;
  addLabel?: string;
  /** Filters shown beside the search box. */
  toolbar?: ReactNode;
}

/** Numbers by size, text by letters with case ignored. */
function compareValues<T>(a: Row<T>, b: Row<T>, columnId: string): number {
  const x = a.getValue<unknown>(columnId);
  const y = b.getValue<unknown>(columnId);
  if (typeof x === "number" && typeof y === "number") return x - y;
  return String(x ?? "").localeCompare(String(y ?? ""), undefined, { sensitivity: "base", numeric: true });
}

function matchesSearch<T>(row: Row<T>, _id: string, query: string): boolean {
  const q = String(query).trim().toLowerCase();
  if (!q) return true;
  return row.getAllCells().some((cell) => {
    const meta = cell.column.columnDef.meta;
    if (meta?.search === false || meta?.numeric) return false;
    const value = cell.getValue();
    return value !== null && value !== undefined && String(value).toLowerCase().includes(q);
  });
}

export function DataTable<T>({
  data,
  columns,
  noun,
  initialSort,
  rowHref,
  rowLabel,
  onEdit,
  onDelete,
  onAdd,
  addLabel,
  toolbar,
}: Props<T>) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: initialSort.id, desc: initialSort.desc ?? false }]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    globalFilterFn: matchesSearch,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSortingRemoval: false,
    defaultColumn: { sortDescFirst: false, sortUndefined: "last", sortingFn: compareValues },
  });

  const rows = table.getRowModel().rows;
  const hasActions = Boolean(onEdit || onDelete);
  const openRow = (event: MouseEvent, row: T) => {
    if ((event.target as HTMLElement).closest("a, button")) return;
    navigate(rowHref(row));
  };

  return (
    <div>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={16} aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${noun[1]}`}
            aria-label={`Search ${noun[1]}`}
          />
        </label>
        {toolbar}
        <p className={`${styles.count} mono`} aria-live="polite">
          {rows.length} {rows.length === 1 ? noun[0] : noun[1]}
        </p>
      </div>

      <div className={styles.panel}>
        {data.length === 0 ? (
          <EmptyState title={`No ${noun[1]} yet`} action={onAdd && <Button onClick={onAdd}>{addLabel}</Button>}>
            Add one to get started.
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState
            title={`No ${noun[1]} match`}
            action={
              search ? (
                <Button variant="secondary" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : undefined
            }
          >
            {search ? `Nothing matches “${search}”.` : "Nothing matches the current filter."}
          </EmptyState>
        ) : (
          <table className={styles.table}>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                        data-numeric={header.column.columnDef.meta?.numeric}
                      >
                        <button type="button" className={styles.sort} onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" && <ArrowUp size={13} aria-hidden />}
                          {sorted === "desc" && <ArrowDown size={13} aria-hidden />}
                        </button>
                      </th>
                    );
                  })}
                  {hasActions && (
                    <th className={styles.actionsHead}>
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} onClick={(e) => openRow(e, row.original)} data-testid="row">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} data-numeric={cell.column.columnDef.meta?.numeric}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  {hasActions && (
                    <td className={styles.actions}>
                      <div>
                        {onEdit && (
                          <IconButton label={`Edit ${rowLabel(row.original)}`} onClick={() => onEdit(row.original)}>
                            <Pencil size={15} aria-hidden />
                          </IconButton>
                        )}
                        {onDelete && (
                          <IconButton label={`Delete ${rowLabel(row.original)}`} onClick={() => onDelete(row.original)}>
                            <Trash2 size={15} aria-hidden />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
