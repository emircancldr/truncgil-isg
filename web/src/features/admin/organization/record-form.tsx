"use client";

import type { QueryKey } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { GlassDialogDescription, GlassDialogTitle } from "@/components/liquid-glass/glass-dialog";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { SubmitButton } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";

/** What an existing record offers besides saving. */
export type Availability = {
  active: boolean;
  /** Tells what stops working before the record is deactivated. */
  warning: string;
  activate: () => Promise<unknown>;
  deactivate: () => Promise<unknown>;
};

/**
 * Creates or edits one master data record. Records are never deleted: an existing one is
 * deactivated after a confirmation, and can be activated again.
 */
export function RecordForm({
  title,
  description,
  refresh,
  check,
  save,
  availability,
  isNew = !availability,
  blocked,
  inDialog = true,
  onClose,
  children,
}: {
  title: string;
  description: ReactNode;
  refresh: readonly QueryKey[];
  /** Marks the wrong fields and tells whether the form may be sent. */
  check: () => boolean;
  save: () => Promise<unknown>;
  /** Left out while the record is being created, and for records that cannot be deactivated. */
  availability?: Availability;
  isNew?: boolean;
  /** Set while something has to be finished first, such as a shape being drawn. */
  blocked?: boolean;
  /** Outside a dialog the headings are plain ones, and an edit can be left with a button. */
  inDialog?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("admin.organization");
  const [asking, setAsking] = useState(false);
  const command = useCommand({
    send: (change: () => Promise<unknown>) => change(),
    refresh,
    onDone: onClose,
  });

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (check()) void command.run(save);
  };

  return (
    <form onSubmit={send} className="flex min-h-0 flex-col gap-4" noValidate>
      {inDialog ? (
        <>
          <GlassDialogTitle>{title}</GlassDialogTitle>
          <GlassDialogDescription>{description}</GlassDialogDescription>
        </>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {availability ? (
            <GlassButton type="button" size="sm" onClick={onClose}>
              {t("back")}
            </GlassButton>
          ) : null}
        </div>
      )}
      <div className="-mx-1 flex min-h-0 flex-col gap-3.5 overflow-y-auto px-1 py-0.5">
        {children}
      </div>
      <CommandAlert error={command.error} />
      {asking && availability ? (
        <>
          <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm">
            {availability.warning}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <GlassButton type="button" size="md" onClick={() => setAsking(false)}>
              {t("cancel")}
            </GlassButton>
            <GlassButton
              type="button"
              size="md"
              material="tinted"
              className="bg-destructive text-white"
              disabled={command.pending}
              onClick={() => void command.run(availability.deactivate).then(() => setAsking(false))}
            >
              {command.pending ? t("saving") : t("deactivateConfirm")}
            </GlassButton>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {!availability ? (
            <GlassButton type="button" size="md" onClick={onClose}>
              {t("cancel")}
            </GlassButton>
          ) : availability.active ? (
            <GlassButton type="button" size="md" onClick={() => setAsking(true)}>
              {t("deactivate")}
            </GlassButton>
          ) : (
            <GlassButton
              type="button"
              size="md"
              disabled={command.pending}
              onClick={() => void command.run(availability.activate)}
            >
              {t("activate")}
            </GlassButton>
          )}
          <SubmitButton pending={command.pending || blocked === true}>
            {command.pending ? t("saving") : t(isNew ? "create" : "save")}
          </SubmitButton>
        </div>
      )}
    </form>
  );
}
