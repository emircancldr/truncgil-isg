import { useListCatalogUnits, type WorkOrderSummary } from "@isg/api-client";
import type { ReactNode } from "react";

import { RecordList, type Row } from "@/features/lists/record-list";
import { useWorkPages } from "@/features/tasks/use-work-pages";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";

type Props = { header: ReactNode; onOpen: (id: string) => void };

/** Repairs units marked done, waiting to be checked; the nearest deadline first (UAT-06). */
export function VerifyQueue({ header, onOpen }: Props) {
  const t = tr.isg.queue;
  const units = useListCatalogUnits({ query: { staleTime: 10 * 60_000 } });
  const toRow = (order: WorkOrderSummary): Row => {
    const unit = units.data?.data.find((u) => u.id === order.unitId)?.name;
    const due = dateTime(order.resolutionDueAt);
    return {
      id: order.id ?? "",
      title: order.title ?? order.woNo ?? "",
      subtitle: [order.woNo, tr.tasks.priority[order.priority ?? ""], unit]
        .filter(Boolean)
        .join(" · "),
      note: due ? (order.overdue ? tr.tasks.due.overdue(due) : t.due(due)) : undefined,
      urgent: order.overdue,
    };
  };
  const { query, rows, total, more } = useWorkPages(
    { status: ["RESOLVED"], sort: ["resolutionDueAt,asc"] },
    true,
    toRow,
  );
  return (
    <RecordList
      title={tr.tabs.review}
      emptyText={t.verifyEmpty}
      header={header}
      rows={rows}
      total={total}
      query={query}
      onOpen={onOpen}
      more={more}
    />
  );
}
