"use client";

import type { AuditLogView } from "@isg/api-client";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";

import { historyOf, type AuditFilters } from "./audit-filters";
import { changesOf, listChange, type Change } from "./changes";
import type { AuditText } from "./use-audit-text";

/** One entry in full: who did it, from where, and the values before and after. */
export function AuditEntry({
  entry,
  text,
  onFilter,
}: {
  entry: AuditLogView;
  text: AuditText;
  /** Shows only the entries these filters match. */
  onFilter: (filters: AuditFilters) => void;
}) {
  const t = useTranslations("admin.audit");
  const format = useFormatter();
  const changes = changesOf(entry);
  const history = historyOf(entry);
  const subject = text.subject(entry);
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <GlassDialogTitle>{text.action(entry.action)}</GlassDialogTitle>
      <GlassDialogDescription>
        {[text.entityType(entry.entityType), subject].filter(Boolean).join(" · ")}
      </GlassDialogDescription>
      <div className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto px-1">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Fact label={t("columns.actor")}>{text.actor(entry)}</Fact>
          <Fact label={t("columns.time")}>
            {entry.occurredAt
              ? format.dateTime(new Date(entry.occurredAt), {
                  dateStyle: "long",
                  timeStyle: "medium",
                })
              : null}
          </Fact>
          {entry.ipAddress ? (
            <Fact label={t("details.ipAddress")}>
              <span className="font-mono text-xs">{entry.ipAddress}</span>
            </Fact>
          ) : null}
          {entry.userAgent ? (
            <Fact label={t("details.userAgent")}>
              <span className="text-xs wrap-anywhere text-muted-foreground">{entry.userAgent}</span>
            </Fact>
          ) : null}
        </dl>
        {changes.length > 0 ? (
          <Changes changes={changes} text={text} compare={Boolean(entry.before)} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t(entry.after ? "details.unchanged" : "details.noValues")}
          </p>
        )}
      </div>
      {entry.actorId || history ? (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:*:flex-1">
          {history ? (
            <GlassButton type="button" size="md" onClick={() => onFilter(history)}>
              {t("details.history")}
            </GlassButton>
          ) : null}
          {entry.actorId ? (
            <GlassButton
              type="button"
              size="md"
              onClick={() => onFilter({ actorId: entry.actorId })}
            >
              {t("details.byActor")}
            </GlassButton>
          ) : null}
        </div>
      ) : null}
      <GlassDialogFooter>
        <GlassDialogClose variant="solid">{t("details.close")}</GlassDialogClose>
      </GlassDialogFooter>
    </div>
  );
}

function Changes({
  changes,
  text,
  compare,
}: {
  changes: readonly Change[];
  text: AuditText;
  /** Whether there are values from before to set the new ones against. */
  compare: boolean;
}) {
  const t = useTranslations("admin.audit.details");
  const cell = "py-2 pr-3 align-top wrap-anywhere last:pr-0";
  return (
    <table aria-label={t("changes")} className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-border/70 text-left text-xs text-muted-foreground">
          <th scope="col" className={cell}>
            {t("field")}
          </th>
          {compare ? (
            <th scope="col" className={cell}>
              {t("before")}
            </th>
          ) : null}
          <th scope="col" className={cell}>
            {t(compare ? "after" : "value")}
          </th>
        </tr>
      </thead>
      <tbody>
        {changes.map((change) => (
          <tr key={change.field} className="border-b border-border/40 last:border-0">
            <th scope="row" className={`${cell} w-1/3 text-left font-medium`}>
              {text.field(change.field)}
            </th>
            <Values change={change} text={text} compare={compare} className={cell} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Old and new side by side; of a list only what was added and removed, as lists can be long. */
function Values({
  change,
  text,
  compare,
  className,
}: {
  change: Change;
  text: AuditText;
  compare: boolean;
  className: string;
}) {
  const t = useTranslations("admin.audit.details");
  const { field, before, after } = change;
  const list = listChange(change);
  if (list) {
    return (
      <td colSpan={2} className={className}>
        {(["added", "removed"] as const).map((kind) =>
          list[kind].length > 0 ? (
            <p key={kind}>
              <span className="text-muted-foreground">{t(kind)}</span>{" "}
              {text.value(field, list[kind])}
            </p>
          ) : null,
        )}
      </td>
    );
  }
  return (
    <>
      {compare ? (
        <td className={`${className} text-muted-foreground`}>{text.value(field, before)}</td>
      ) : null}
      <td className={className}>{text.value(field, after)}</td>
    </>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
