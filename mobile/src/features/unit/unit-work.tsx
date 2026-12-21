import { useListMyTeams, type WorkOrderSummary } from "@isg/api-client";
import { UNIT_TABS, unitSort, type UnitTab } from "@isg/api-client/workorder";
import { useState } from "react";

import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { RecordList } from "@/features/lists/record-list";
import { workOrderRow } from "@/features/lists/rows";
import { useWorkPages } from "@/features/tasks/use-work-pages";
import { tr } from "@/messages/tr";

const TABS = Object.keys(UNIT_TABS) as UnitTab[];

type Props = { onOpen: (id: string) => void };

/**
 * The unit manager's desk (UAT-04): the unit's work by where it stands, the most urgent first,
 * and who holds each job. Opening one leads to assigning or returning it.
 */
export function UnitWork({ onOpen }: Props) {
  const t = tr.unit.work;
  const [tab, setTab] = useState<UnitTab>("waiting");
  const [unitId, setUnitId] = useState("");
  const teams = useListMyTeams({ query: { staleTime: 30_000 } });
  const teamList = teams.data?.data ?? [];
  const people = new Map(
    teamList.flatMap((team) => (team.members ?? []).map((m) => [m.userId, m.fullName])),
  );
  const toRow = (order: WorkOrderSummary) => {
    const row = workOrderRow(order);
    const name = order.assigneeId ? people.get(order.assigneeId) : undefined;
    const holder = name ? t.assignee(name) : order.assigneeId ? undefined : t.unassigned;
    return { ...row, subtitle: [row.subtitle, holder].filter(Boolean).join(" · ") };
  };
  const { query, rows, total, more } = useWorkPages(
    { status: UNIT_TABS[tab], unitId: unitId || undefined, sort: [unitSort(tab)] },
    true,
    toRow,
  );

  if (teams.isSuccess && teamList.length === 0) {
    return (
      <Screen>
        <AppText variant="title">{tr.tabs.unitWork}</AppText>
        <AppText color="textMuted">{t.noTeam}</AppText>
      </Screen>
    );
  }
  return (
    <RecordList
      title={tr.tabs.unitWork}
      emptyText={t.empty[tab]}
      header={
        <>
          <Segmented<UnitTab>
            label={t.status}
            value={tab}
            onChange={setTab}
            options={TABS.map((value) => ({ value, label: t.tabs[value] }))}
          />
          {teamList.length > 1 ? (
            <Segmented<string>
              label={t.unit}
              value={unitId}
              onChange={setUnitId}
              options={[
                { value: "", label: t.allUnits },
                ...teamList.map((team) => ({
                  value: team.unitId ?? "",
                  label: team.unitName ?? "",
                })),
              ]}
            />
          ) : null}
        </>
      }
      rows={rows}
      total={total}
      query={query}
      onOpen={onOpen}
      more={more}
    />
  );
}
