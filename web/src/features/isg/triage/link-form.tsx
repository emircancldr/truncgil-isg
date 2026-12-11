"use client";

import { linkReport, useSearchWorkOrders, type SearchWorkOrdersParams } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { Check, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDeferredValue, useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

import { ifMatch } from "../command-error";
import { CommandAlert } from "../components/command-alert";
import { PriorityChip, WorkOrderStatusChip } from "../components/chips";
import { reportKeys } from "../review/keys";
import { useCommand } from "../use-command";

import { input, SubmitButton } from "./form-parts";
import type { TriageTarget } from "./triage-actions";

/** Work orders a duplicate may join: everything not closed or cancelled. */
export const OPEN_STATUSES: SearchWorkOrdersParams["status"] = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "RETURNED",
  "RESOLVED",
];

/** Links the report to an open work order for the same hazard as a duplicate. */
export function LinkForm({ report }: { report: TriageTarget }) {
  const t = useTranslations("isg.triage");
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim());
  const [chosen, setChosen] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const found = useSearchWorkOrders(
    { q: q || undefined, status: OPEN_STATUSES, size: 8 },
    { query: { placeholderData: keepPreviousData } },
  );
  const link = useCommand({
    send: (workOrderId: string) =>
      linkReport(report.id, { workOrderId }, { headers: ifMatch(report.version) }),
    refresh: reportKeys(report.id),
  });
  const workOrders = found.data?.data.content ?? [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (chosen) void link.run(chosen);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <label className="relative">
        <span className="sr-only">{t("link.search")}</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("link.placeholder")}
          className={cn(input, "h-11 pl-10")}
        />
      </label>

      <div role="radiogroup" aria-label={t("link.choose")} className="flex flex-col gap-2">
        {found.isPending ? (
          <div className="h-16 animate-pulse rounded-2xl bg-foreground/5" aria-hidden />
        ) : workOrders.length === 0 ? (
          <p className="rounded-2xl bg-foreground/5 px-3.5 py-3 text-sm text-muted-foreground">
            {t("link.none")}
          </p>
        ) : (
          workOrders.map((wo) => {
            const selected = wo.id === chosen;
            return (
              <button
                key={wo.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setChosen(wo.id ?? null)}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors",
                  selected
                    ? "border-primary/50 bg-primary/8 ring-3 ring-primary/15"
                    : "border-border/70 bg-card/60 hover:border-primary/30",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border",
                  )}
                  aria-hidden
                >
                  {selected ? <Check className="size-3.5" /> : null}
                </span>
                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {wo.woNo}
                  </span>
                  <span className="line-clamp-2 text-sm font-medium">{wo.title}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <PriorityChip priority={wo.priority} />
                    <WorkOrderStatusChip status={wo.status} />
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>

      {touched && !chosen ? (
        <p className="text-xs font-medium text-destructive">{t("link.required")}</p>
      ) : (
        <p className="text-xs text-muted-foreground">{t("link.hint")}</p>
      )}
      <CommandAlert error={link.error} />
      <SubmitButton pending={link.pending}>
        {link.pending ? t("sending") : t("link.submit")}
      </SubmitButton>
    </form>
  );
}
