"use client";

import {
  convertReport,
  useListCatalogCategories,
  useListCatalogUnits,
  useListSlaPolicies,
} from "@isg/api-client";
import {
  defaultTitle,
  FALLBACK_PRIORITY,
  previewDueDates,
  PRIORITIES,
  suggestRouting,
  TITLE_MAX,
  type Priority,
} from "@isg/api-client/triage";
import { CalendarClock, Sparkles } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

import { ifMatch } from "../command-error";
import { CommandAlert } from "../components/command-alert";
import { reportKeys } from "../review/keys";
import { wholeUnits } from "../duration";
import { useCommand } from "../use-command";

import { Field, input, SubmitButton } from "./form-parts";
import type { TriageTarget } from "./triage-actions";

const LOOKUP = { query: { staleTime: 10 * 60_000 } };

/**
 * Opens a work order from the report (UAT-04). Unit and priority follow the category until the
 * specialist changes them; the due dates shown are those the SLA policy will set.
 */
export function ConvertForm({ report }: { report: TriageTarget }) {
  const t = useTranslations("isg.triage.convert");
  const tt = useTranslations("isg");
  const format = useFormatter();
  const categories = useListCatalogCategories(LOOKUP);
  const units = useListCatalogUnits(LOOKUP);
  const sla = useListSlaPolicies(LOOKUP);

  const [title, setTitle] = useState(() => defaultTitle(report.description));
  const [categoryId, setCategoryId] = useState(report.categoryId);
  const [chosenUnit, setChosenUnit] = useState<string>();
  const [chosenPriority, setChosenPriority] = useState<Priority>();
  const [interim, setInterim] = useState("");
  const [touched, setTouched] = useState(false);

  const suggestion = useMemo(
    () => suggestRouting(categoryId, categories.data?.data ?? []),
    [categoryId, categories.data],
  );
  const unitId = chosenUnit ?? suggestion.unitId;
  const priority = chosenPriority ?? suggestion.priority ?? FALLBACK_PRIORITY;
  const due = previewDueDates(priority, sla.data?.data ?? []);

  const errors = {
    title: !title.trim() ? t("titleRequired") : null,
    unit: !unitId ? t("unitRequired") : null,
    interim: priority === "P1" && !interim.trim() ? t("interimRequired") : null,
  };
  const valid = !errors.title && !errors.unit && !errors.interim;

  const convert = useCommand({
    send: () =>
      convertReport(
        report.id,
        {
          title: title.trim(),
          unitId: unitId!,
          priority,
          categoryId,
          interimMeasure: interim.trim() || undefined,
        },
        { headers: ifMatch(report.version) },
      ),
    refresh: reportKeys(report.id),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (valid) void convert.run(undefined);
  };
  const show = (error: string | null) => (touched ? error : null);
  const duration = (minutes: number) => {
    const { count, unit } = wholeUnits(minutes);
    return t(unit, { count });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label={t("title")} htmlFor="convert-title" error={show(errors.title)}>
        <input
          id="convert-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX}
          aria-invalid={Boolean(show(errors.title)) || undefined}
          className={cn(input, "h-11")}
        />
      </Field>

      <Field label={t("category")} htmlFor="convert-category">
        <select
          id="convert-category"
          value={categoryId ?? ""}
          onChange={(e) => setCategoryId(e.target.value || undefined)}
          className={cn(input, "h-11")}
        >
          <option value="">{t("noCategory")}</option>
          {(categories.data?.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.parentId ? `— ${c.name}` : c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label={t("unit")}
        htmlFor="convert-unit"
        error={show(errors.unit)}
        hint={
          !chosenUnit && suggestion.unitId ? (
            <span className="inline-flex items-center gap-1">
              <Sparkles className="size-3" aria-hidden />
              {t("suggested")}
            </span>
          ) : undefined
        }
      >
        <select
          id="convert-unit"
          value={unitId ?? ""}
          onChange={(e) => setChosenUnit(e.target.value || undefined)}
          aria-invalid={Boolean(show(errors.unit)) || undefined}
          className={cn(input, "h-11")}
        >
          <option value="">{t("chooseUnit")}</option>
          {(units.data?.data ?? []).map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t("priority")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {PRIORITIES.map((p) => {
            const terms = sla.data?.data.find((s) => s.priority === p);
            return (
              <label
                key={p}
                className={cn(
                  "flex cursor-pointer flex-col gap-0.5 rounded-2xl border px-3 py-2.5 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
                  p === priority
                    ? "border-primary/50 bg-primary/8"
                    : "border-border/70 bg-card/60 hover:border-primary/30",
                )}
              >
                <input
                  type="radio"
                  name="priority"
                  value={p}
                  checked={p === priority}
                  onChange={() => setChosenPriority(p)}
                  className="sr-only"
                />
                <span className="text-sm font-semibold">
                  <span className="font-mono">{p}</span> · {tt(`priority.${p}`)}
                </span>
                {terms?.resolutionMinutes !== undefined ? (
                  <span className="text-xs text-muted-foreground">
                    {t("resolveIn", { time: duration(terms.resolutionMinutes) })}
                  </span>
                ) : null}
              </label>
            );
          })}
        </div>
        {!chosenPriority && suggestion.priority ? (
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="size-3" aria-hidden />
            {t("suggested")}
          </p>
        ) : null}
      </fieldset>

      <Field
        label={priority === "P1" ? t("interimRequiredLabel") : t("interim")}
        htmlFor="convert-interim"
        error={show(errors.interim)}
        hint={t("interimHint")}
      >
        <textarea
          id="convert-interim"
          value={interim}
          onChange={(e) => setInterim(e.target.value)}
          maxLength={2000}
          rows={3}
          aria-invalid={Boolean(show(errors.interim)) || undefined}
          placeholder={t("interimPlaceholder")}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>

      {due ? (
        <div className="flex flex-col gap-1.5 rounded-2xl bg-foreground/5 px-3.5 py-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium">
            <CalendarClock className="size-4 text-primary-text" aria-hidden />
            {t("dueTitle")}
          </p>
          <p className="text-muted-foreground">
            {t("responseDue", {
              at: format.dateTime(due.response, { dateStyle: "medium", timeStyle: "short" }),
              time: duration(due.responseMinutes),
            })}
          </p>
          <p className="text-muted-foreground">
            {t("resolutionDue", {
              at: format.dateTime(due.resolution, { dateStyle: "medium", timeStyle: "short" }),
              time: duration(due.resolutionMinutes),
            })}
          </p>
        </div>
      ) : null}

      <CommandAlert error={convert.error} />
      <SubmitButton pending={convert.pending}>
        {convert.pending ? tt("triage.sending") : t("submit")}
      </SubmitButton>
    </form>
  );
}
