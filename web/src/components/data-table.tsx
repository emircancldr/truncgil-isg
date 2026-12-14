import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

export type Sort = { id: string; desc: boolean };

export type Column<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Widths, and the screen size from which the column shows. */
  className?: string;
  sortable?: boolean;
};

type Props<Row> = {
  /** Names the table for screen readers. */
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  sort?: Sort;
  onSort?: (next: Sort) => void;
  loading?: boolean;
  /** Dims the rows while the next page or filter loads. */
  stale?: boolean;
  empty: ReactNode;
};

const SKELETON_ROWS = 6;

/** A list that the server filters, sorts and pages. Sorting a new column starts ascending. */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  onSort,
  loading,
  stale,
  empty,
}: Props<Row>) {
  return (
    <GlassCard className="animate-rise-in overflow-hidden rounded-[28px] p-0 [animation-delay:80ms]">
      <div className="overflow-x-auto">
        <table aria-label={label} aria-busy={loading} className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border/70 text-left">
              {columns.map((column) => (
                <HeaderCell key={column.id} column={column} sort={sort} onSort={onSort} />
              ))}
            </tr>
          </thead>
          <tbody className={cn(stale && "opacity-60 transition-opacity")}>
            {loading
              ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                  <tr key={i} className="border-b border-border/40 last:border-0">
                    <td colSpan={columns.length} className="px-4 py-3">
                      <div className="h-8 animate-pulse rounded-xl bg-foreground/5" />
                    </td>
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className="border-b border-border/40 transition-colors last:border-0 hover:bg-primary/5"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn("px-4 py-3 align-middle", column.className)}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {!loading && rows.length === 0 ? (
        <p className="px-6 py-14 text-center text-muted-foreground">{empty}</p>
      ) : null}
    </GlassCard>
  );
}

function HeaderCell<Row>({
  column,
  sort,
  onSort,
}: {
  column: Column<Row>;
  sort?: Sort;
  onSort?: (next: Sort) => void;
}) {
  const sorted = sort?.id === column.id ? sort : undefined;
  const Icon = !sorted ? ChevronsUpDown : sorted.desc ? ArrowDown : ArrowUp;
  return (
    <th
      scope="col"
      aria-sort={sorted ? (sorted.desc ? "descending" : "ascending") : undefined}
      className={cn(
        "px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase",
        column.className,
      )}
    >
      {column.sortable && onSort ? (
        <button
          type="button"
          onClick={() => onSort({ id: column.id, desc: sorted ? !sorted.desc : false })}
          className="inline-flex items-center gap-1 rounded uppercase hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          {column.header}
          <Icon className={cn("size-3.5", !sorted && "opacity-50")} aria-hidden />
        </button>
      ) : (
        column.header
      )}
    </th>
  );
}
