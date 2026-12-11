import { CircleAlert, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import type { CommandError } from "../command-error";

/** The outcome of a failed command, above the buttons that sent it. */
export function CommandAlert({
  error,
  className,
}: {
  error: CommandError | null;
  className?: string;
}) {
  const t = useTranslations("isg.errors");
  if (!error) {
    return null;
  }
  const conflict = error.kind === "conflict";
  const Icon = conflict ? RefreshCw : CircleAlert;
  return (
    <div
      role="alert"
      className={cn(
        "flex animate-rise-in items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-sm",
        conflict
          ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200"
          : "border-destructive/25 bg-destructive/10 text-destructive",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{t.has(error.key) ? t(error.key) : t("unknown")}</span>
    </div>
  );
}
