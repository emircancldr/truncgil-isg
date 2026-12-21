"use client";

import { useListMyTeams, useSearchWorkOrders, type WorkOrderSummary } from "@isg/api-client";
import {
  assignable,
  responsePending,
  returnable,
  UNIT_TABS,
  unitSort,
  type UnitTab,
} from "@isg/api-client/workorder";
import { keepPreviousData } from "@tanstack/react-query";
import { AlarmClock, Inbox, UserRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { PriorityChip, WorkOrderStatusChip } from "@/features/isg/components/chips";
import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { TeamLoad } from "./team-load";
import { WorkDialog, type Target, type TeamStatus, type WorkDialogState } from "./work-dialogs";

const PAGE = 20;
const TABS = Object.keys(UNIT_TABS) as UnitTab[];

/**
 * The unit manager's desk (UAT-04): who in the team carries how much, the unit's work by where
 * it stands, and on work nobody has started yet, assign it, hand it to someone else, or give it
 * back to OHS when it is not the unit's job.
 */
export function UnitWork() {
  const t = useTranslations("unit.work");
  const tTeam = useTranslations("unit.team");
  const [tab, setTab] = useState<UnitTab>("waiting");
  const [unitId, setUnitId] = useState("");
  const [size, setSize] = useState(PAGE);
  const [dialog, setDialog] = useState<WorkDialogState | null>(null);

  const teams = useListMyTeams({ query: { staleTime: 30_000 } });
  const result = useSearchWorkOrders(
    { status: UNIT_TABS[tab], unitId: unitId || undefined, sort: [unitSort(tab)], page: 0, size },
    { query: { placeholderData: keepPreviousData, refetchInterval: 60_000 } },
  );

  const teamList = useMemo(() => teams.data?.data ?? [], [teams.data]);
  const people = useMemo(
    () =>
      new Map(teamList.flatMap((team) => (team.members ?? []).map((m) => [m.userId, m.fullName]))),
    [teamList],
  );
  const unitName = useMemo(
    () => new Map(teamList.map((team) => [team.unitId, team.unitName])),
    [teamList],
  );
  const page = result.data?.data;
  const items = (page?.content ?? []).filter((wo): wo is Target => Boolean(wo.id));
  const total = page?.totalElements ?? 0;
  const noTeam = teams.isSuccess && teamList.length === 0;
  const teamStatus: TeamStatus = teams.isError ? "error" : teams.isSuccess ? "ready" : "loading";

  const open = (kind: WorkDialogState["kind"], workOrder: Target) =>
    setDialog({ kind, workOrder, open: true });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
      </header>

      {noTeam ? (
        <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
          <p className="text-muted-foreground">{t("noTeam")}</p>
        </GlassCard>
      ) : (
        <>
          {teams.isError ? (
            <LoadError
              message={tTeam("loadError")}
              onRetry={() => void teams.refetch()}
              retrying={teams.isFetching}
            />
          ) : null}
          {teamList.length > 0 ? <TeamLoad teams={teamList} /> : null}

          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="-mx-1 max-w-full overflow-x-auto px-1 py-1">
                <GlassTabs<UnitTab>
                  aria-label={t("status")}
                  value={tab}
                  onValueChange={(next) => {
                    setTab(next);
                    setSize(PAGE);
                  }}
                  size="md"
                  options={TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
                />
              </div>
              {teamList.length > 1 ? (
                <label className="ml-auto">
                  <span className="sr-only">{t("unit")}</span>
                  <select
                    value={unitId}
                    onChange={(e) => {
                      setUnitId(e.target.value);
                      setSize(PAGE);
                    }}
                    className={field}
                  >
                    <option value="">{t("allUnits")}</option>
                    {teamList.map((team) => (
                      <option key={team.unitId} value={team.unitId}>
                        {team.unitName}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            <p className="text-sm text-muted-foreground" aria-live="polite">
              {result.data ? t("count", { count: total }) : " "}
            </p>

            {result.isError ? (
              <LoadError
                message={t("loadError")}
                onRetry={() => void result.refetch()}
                retrying={result.isFetching}
              />
            ) : null}

            {result.isPending ? (
              <div className="flex flex-col gap-3" aria-hidden>
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="h-28 animate-pulse rounded-[22px] bg-foreground/5" />
                ))}
              </div>
            ) : result.isError && items.length === 0 ? null : items.length === 0 ? (
              <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
                  <Inbox className="size-7" aria-hidden />
                </span>
                <p className="text-muted-foreground">{t(`empty.${tab}`)}</p>
              </GlassCard>
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((wo, i) => (
                  <li
                    key={wo.id}
                    className="animate-rise-in"
                    style={{ animationDelay: `${Math.min(i, 10) * 0.04}s` }}
                  >
                    <WorkRow
                      workOrder={wo}
                      assignee={wo.assigneeId ? people.get(wo.assigneeId) : undefined}
                      unit={teamList.length > 1 ? unitName.get(wo.unitId) : undefined}
                      onAssign={() => open("assign", wo)}
                      onReturn={() => open("return", wo)}
                    />
                  </li>
                ))}
              </ul>
            )}

            {items.length < total ? (
              <GlassButton
                type="button"
                size="md"
                onClick={() => setSize(size + PAGE)}
                className="self-center"
              >
                {t("loadMore")}
              </GlassButton>
            ) : null}
          </section>
        </>
      )}

      <WorkDialog
        state={dialog}
        team={teamList.find((team) => team.unitId === dialog?.workOrder.unitId)}
        teamStatus={teamStatus}
        onClose={() => setDialog((last) => (last ? { ...last, open: false } : null))}
      />
    </div>
  );
}

function WorkRow({
  workOrder: wo,
  assignee,
  unit,
  onAssign,
  onReturn,
}: {
  workOrder: WorkOrderSummary;
  assignee: string | undefined;
  unit: string | undefined;
  onAssign: () => void;
  onReturn: () => void;
}) {
  const t = useTranslations("unit.work");
  const format = useFormatter();
  const titleId = useId();
  const due = responsePending(wo.status) ? wo.responseDueAt : wo.resolutionDueAt;
  const at = due
    ? format.dateTime(new Date(due), { dateStyle: "medium", timeStyle: "short" })
    : null;
  const actions = assignable(wo.status) || returnable(wo.status);

  return (
    <GlassCard
      role="article"
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-muted-foreground">{wo.woNo}</span>
          <PriorityChip priority={wo.priority} />
          <WorkOrderStatusChip status={wo.status} />
          {unit ? <span className="text-xs text-muted-foreground">{unit}</span> : null}
        </div>
        <Link
          id={titleId}
          href={`/gorevlerim/${wo.id}`}
          className="line-clamp-2 w-fit font-medium hover:text-primary-text hover:underline focus-visible:rounded-md focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          {wo.title}
        </Link>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3.5" aria-hidden />
            {assignee ? t("assignee", { name: assignee }) : t("unassigned")}
          </span>
          {at ? (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                wo.overdue && "font-semibold text-destructive",
              )}
            >
              <AlarmClock className="size-3.5" aria-hidden />
              {wo.overdue
                ? t("overdue", { at })
                : t(responsePending(wo.status) ? "responseDue" : "resolutionDue", { at })}
            </span>
          ) : null}
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 gap-2">
          {returnable(wo.status) ? (
            <GlassButton type="button" size="sm" onClick={onReturn}>
              {t("return")}
            </GlassButton>
          ) : null}
          {assignable(wo.status) ? (
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              className="bg-primary text-primary-foreground"
              onClick={onAssign}
            >
              {wo.status === "ASSIGNED" ? t("reassign") : t("assign")}
            </GlassButton>
          ) : null}
        </div>
      ) : null}
    </GlassCard>
  );
}
