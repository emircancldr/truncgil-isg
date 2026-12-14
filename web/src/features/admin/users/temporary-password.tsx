"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";

export type Issued = { reason: "created" | "reset"; name: string; password: string };

/** The only time the API shows this password, so it stays until the administrator closes it. */
export function TemporaryPassword({ issued }: { issued: Issued }) {
  const t = useTranslations("admin.users");
  const [copied, setCopied] = useState(false);

  // Without clipboard access the password is still on screen and can be selected by hand.
  const copy = () =>
    navigator.clipboard?.writeText(issued.password).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <div className="flex flex-col gap-4">
      <GlassDialogTitle>{t(`password.${issued.reason}Title`)}</GlassDialogTitle>
      <GlassDialogDescription>
        {t("password.description", { name: issued.name })}
      </GlassDialogDescription>
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/70 py-2 pr-2 pl-4">
        <output
          aria-label={t("password.label")}
          className="font-mono text-base font-semibold break-all select-all"
        >
          {issued.password}
        </output>
        <GlassButton
          type="button"
          size="md"
          onClick={copy}
          icon={copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        >
          {copied ? t("password.copied") : t("password.copy")}
        </GlassButton>
      </div>
      <GlassDialogFooter>
        <GlassDialogClose variant="solid">{t("close")}</GlassDialogClose>
      </GlassDialogFooter>
    </div>
  );
}
