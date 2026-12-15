import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import type { UserStatus } from "./user-filters";

const STYLES: Record<UserStatus, string> = {
  ACTIVE: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  LOCKED: "bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:text-amber-300",
  INACTIVE: "bg-foreground/8 text-muted-foreground ring-foreground/15",
};

export function UserStatusChip({ status }: { status?: UserStatus }) {
  const t = useTranslations("admin.users.status");
  if (!status) {
    return null;
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        STYLES[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t(status)}
    </span>
  );
}
