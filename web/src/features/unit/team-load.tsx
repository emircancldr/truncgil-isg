"use client";

import type { Team } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { GlassCard } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

/** How much open work each member of the manager's units carries, to pick who gets the next. */
export function TeamLoad({ teams }: { teams: Team[] }) {
  const t = useTranslations("unit.team");
  return (
    <section aria-labelledby="team-load" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="team-load" className="text-lg font-semibold tracking-tight">
          {t("title")}
        </h2>
        <p className="text-xs text-muted-foreground">{t("hint")}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {teams.map((team) => (
          <TeamCard key={team.unitId} team={team} showUnit={teams.length > 1} />
        ))}
      </div>
    </section>
  );
}

function TeamCard({ team, showUnit }: { team: Team; showUnit: boolean }) {
  const t = useTranslations("unit.team");
  const members = team.members ?? [];
  const most = Math.max(1, ...members.map((m) => m.activeWorkOrders ?? 0));
  return (
    <GlassCard className="flex flex-col gap-3 rounded-[22px] p-4">
      {showUnit ? (
        <p className="text-sm font-semibold">
          {team.unitName}
          <span className="ml-2 font-mono text-xs text-muted-foreground">{team.unitCode}</span>
        </p>
      ) : null}
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-2.5" aria-label={team.unitName}>
          {members.map((member) => {
            const count = member.activeWorkOrders ?? 0;
            return (
              <li key={member.userId} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{member.fullName}</span>
                    {member.memberRole === "MANAGER" ? (
                      <span className="ml-2 text-xs text-muted-foreground">{t("manager")}</span>
                    ) : member.title ? (
                      <span className="ml-2 text-xs text-muted-foreground">{member.title}</span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      count === 0 ? "text-muted-foreground" : "font-semibold",
                    )}
                  >
                    {t("active", { count })}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-foreground/8" aria-hidden>
                  <div
                    className="h-full rounded-full bg-primary/70 transition-[width] duration-500"
                    style={{ width: `${(count / most) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </GlassCard>
  );
}
