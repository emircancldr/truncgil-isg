"use client";

import {
  changeCompanyLogo,
  getGetCompanyQueryKey,
  removeCompanyLogo,
  useGetCompany,
} from "@isg/api-client";
import { ImageUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { CompanyLogo } from "@/features/company/company-logo";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { useCommand } from "@/features/isg/use-command";
import { useHydrated } from "@/lib/use-hydrated";

/** The API's upload limit. */
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg"];

/** Shows the logo as it is stored; a new one replaces it as soon as it is chosen. */
export function CompanyLogoField() {
  const t = useTranslations("admin.settings.company");
  const picker = useRef<HTMLInputElement>(null);
  const [refused, setRefused] = useState<"type" | "size" | null>(null);
  const result = useGetCompany();
  // The menu asks for the company too and may have the answer before this part is taken over.
  const ready = useHydrated() && result.isSuccess;
  const company = ready ? result.data?.data : undefined;
  const change = useCommand({
    send: async (file: File | null) => {
      await (file ? changeCompanyLogo({ file }) : removeCompanyLogo());
    },
    refresh: [getGetCompanyQueryKey()],
  });

  const choose = (file: File | undefined) => {
    if (!file) return;
    change.clearError();
    const problem = !TYPES.includes(file.type) ? "type" : file.size > MAX_BYTES ? "size" : null;
    setRefused(problem);
    if (!problem) void change.run(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{t("logo")}</span>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-24 w-44 shrink-0 place-items-center rounded-2xl border border-border/70 bg-white p-3">
          {company?.logoVersion ? (
            <CompanyLogo company={company} className="max-h-full max-w-full dark:p-0" />
          ) : (
            <span className="text-center text-xs text-neutral-500">
              {ready ? t("noLogo") : null}
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <div className="flex flex-wrap gap-2">
            <GlassButton
              type="button"
              size="sm"
              icon={<ImageUp aria-hidden />}
              disabled={change.pending || !ready}
              onClick={() => picker.current?.click()}
            >
              {t(change.pending ? "uploading" : company?.logoVersion ? "replace" : "upload")}
            </GlassButton>
            {company?.logoVersion ? (
              <GlassButton
                type="button"
                size="sm"
                icon={<Trash2 aria-hidden />}
                disabled={change.pending}
                onClick={() => void change.run(null)}
              >
                {t("remove")}
              </GlassButton>
            ) : null}
          </div>
          <p className="max-w-xs text-xs text-muted-foreground">{t("logoHint")}</p>
        </div>
      </div>
      <input
        ref={picker}
        type="file"
        accept={TYPES.join(",")}
        aria-label={t("logo")}
        className="hidden"
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = ""; // so choosing the same file again is a change
        }}
      />
      {refused ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(`refused.${refused}`)}
        </p>
      ) : null}
      <CommandAlert error={change.error} />
    </div>
  );
}
