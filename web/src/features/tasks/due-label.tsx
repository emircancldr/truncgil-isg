import { responsePending } from "@isg/api-client/workorder";
import { AlarmClock } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/** The deadline that matters now, red once it has passed. */
export function DueLabel({
  status,
  responseDueAt,
  resolutionDueAt,
  overdue,
}: {
  status?: string;
  responseDueAt?: string;
  resolutionDueAt?: string;
  overdue?: boolean;
}) {
  const t = useTranslations("tasks.due");
  const format = useFormatter();
  const response = responsePending(status);
  const due = response ? responseDueAt : resolutionDueAt;
  if (!due) {
    return null;
  }
  const at = format.dateTime(new Date(due), { dateStyle: "medium", timeStyle: "short" });
  return (
    <span
      className={cn("inline-flex items-center gap-1", overdue && "font-semibold text-destructive")}
    >
      <AlarmClock className="size-3.5" aria-hidden />
      {overdue ? t("overdue", { at }) : t(response ? "response" : "resolution", { at })}
    </span>
  );
}
