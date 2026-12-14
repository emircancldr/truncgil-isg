import {
  getSearchUsersQueryKey,
  importEmployees,
  type ImportPreview,
  type ImportResult,
  type PreviewRow,
} from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input, SubmitButton } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

import { Counts, RowErrors } from "./import-report";

const MIN_PASSWORD = 10;

type Props = {
  file: File;
  preview: ImportPreview;
  onBack: () => void;
  onDone: (result: ImportResult) => void;
};

export function PreviewStep({ file, preview, onBack, onDone }: Props) {
  const t = useTranslations("admin.import");
  const { newRows = 0, existingRows = 0, errorRows = 0, rows = [], errors = [] } = preview;
  const ready = newRows + existingRows;
  const [password, setPassword] = useState("");
  const [checked, setChecked] = useState(false);
  const tooShort = newRows > 0 && [...password].length < MIN_PASSWORD;
  const save = useCommand({
    send: async () =>
      (await importEmployees({ file, initialPassword: newRows > 0 ? password : undefined })).data,
    refresh: [getSearchUsersQueryKey()],
    onDone,
  });

  const send = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (!tooShort) void save.run(undefined);
  };

  return (
    <div className="flex flex-col gap-5">
      <Counts
        items={[
          { label: t("counts.new"), value: newRows, tone: "good" },
          { label: t("counts.existing"), value: existingRows },
          { label: t("counts.errors"), value: errorRows, tone: errorRows > 0 ? "bad" : undefined },
        ]}
      />
      <RowErrors errors={errors} title={t("errors.willSkip", { count: errorRows })} />
      {rows.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">{t("preview.rows", { count: rows.length })}</h2>
          <DataTable
            label={t("steps.preview")}
            columns={columns(t)}
            rows={rows}
            rowKey={(row) => String(row.row)}
            empty={null}
          />
        </section>
      ) : null}

      <GlassCard className="rounded-[28px] p-5 sm:p-6">
        <form onSubmit={send} noValidate className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{file.name}</p>
          {ready === 0 ? <p className="text-sm font-medium">{t("preview.nothing")}</p> : null}
          {existingRows > 0 ? (
            <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm">
              {t("preview.overwrite", { count: existingRows })}
            </p>
          ) : null}
          {newRows > 0 ? (
            <Field
              label={t("preview.password")}
              htmlFor="import-password"
              hint={t("preview.passwordHint")}
              error={checked && tooShort ? t("preview.passwordShort") : null}
            >
              <input
                id="import-password"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={password}
                aria-invalid={(checked && tooShort) || undefined}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(input, "h-11 max-w-sm font-mono")}
              />
            </Field>
          ) : null}
          <CommandAlert error={save.error} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <GlassButton type="button" size="md" disabled={save.pending} onClick={onBack}>
              {t("preview.other")}
            </GlassButton>
            {ready > 0 ? (
              <SubmitButton pending={save.pending}>
                {save.pending ? t("preview.saving") : t("preview.submit", { count: ready })}
              </SubmitButton>
            ) : null}
          </div>
        </form>
      </GlassCard>
    </div>
  );
}

function columns(t: ReturnType<typeof useTranslations<"admin.import">>): Column<PreviewRow>[] {
  return [
    { id: "row", header: t("columns.row"), cell: ({ row }) => row },
    {
      id: "employeeNo",
      header: t("columns.employeeNo"),
      cell: ({ employeeNo }) => <span className="font-mono text-xs">{employeeNo}</span>,
    },
    {
      id: "fullName",
      header: t("columns.fullName"),
      className: "min-w-44",
      cell: ({ fullName, email, phone }) => (
        <>
          <span className="block font-medium">{fullName}</span>
          <span className="text-xs text-muted-foreground">
            {[email, phone].filter(Boolean).join(" · ")}
          </span>
        </>
      ),
    },
    { id: "jobTitle", header: t("columns.jobTitle"), cell: ({ jobTitle }) => jobTitle ?? "—" },
    {
      id: "unit",
      header: t("columns.unit"),
      cell: ({ unitName, memberRole }) =>
        unitName ? `${unitName} (${t(memberRole === "MANAGER" ? "manager" : "staff")})` : "—",
    },
    {
      id: "change",
      header: t("columns.change"),
      cell: ({ existing }) => t(existing ? "counts.existing" : "counts.new"),
    },
  ];
}
