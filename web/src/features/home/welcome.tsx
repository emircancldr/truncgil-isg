import { ArrowRight, Building2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { GlassCard } from "@/components/liquid-glass";
import { getCurrentUser } from "@/features/auth/server/session";
import { NavIcon } from "@/features/navigation/components/nav-icon";
import { isPlanned, menuFor } from "@/features/navigation/menu";

import { greetingKey } from "./greeting";

/** Home screen: a greeting, the report shortcut, the user's screens and units. */
export async function Welcome() {
  const user = await getCurrentUser();
  const t = await getTranslations();
  const firstName = user.fullName.split(/\s+/)[0] ?? "";
  const shortcuts = menuFor(user.permissions)
    .flatMap((section) => section.items)
    .filter((item) => item.href !== "/" && item.href !== "/bildirimler/yeni");
  const canReport = user.permissions.includes("report.create");

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <section className="flex animate-rise-in flex-col gap-3">
        <p className="text-sm font-medium text-primary">
          {t(`home.greeting.${greetingKey(new Date())}`)}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {firstName}
          <span className="text-brand-orange">.</span>
        </h1>
        <div className="flex flex-wrap gap-2">
          {user.roles.map((role) => (
            <span
              key={role}
              className="rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-foreground/80 backdrop-blur"
            >
              {t(`roles.${role}`)}
            </span>
          ))}
        </div>
        <p className="text-muted-foreground">{t("home.intro")}</p>
      </section>

      {canReport ? (
        <Link
          href="/bildirimler/yeni"
          className="group relative block animate-rise-in overflow-hidden rounded-[28px] [animation-delay:100ms] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <div className="relative flex items-center gap-5 bg-gradient-to-br from-brand-red via-brand-red to-brand-orange p-6 text-white sm:p-8">
            <div
              aria-hidden
              className="absolute -top-24 -right-16 size-72 rounded-full opacity-40 transition-transform duration-700 group-hover:scale-125"
              style={{ backgroundImage: "radial-gradient(closest-side, #ffd0b8, transparent)" }}
            />
            <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/40 backdrop-blur">
              <NavIcon name="report-new" className="size-7" />
            </span>
            <span className="relative flex min-w-0 flex-col gap-1">
              <span className="text-xl font-semibold sm:text-2xl">{t("home.reportCta")}</span>
              <span className="text-sm text-white/85">{t("home.reportCtaHint")}</span>
            </span>
            <ArrowRight
              className="relative ml-auto size-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden
            />
          </div>
        </Link>
      ) : null}

      {shortcuts.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            {t("home.shortcuts")}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shortcuts.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="group animate-rise-in rounded-[24px] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                style={{ animationDelay: `${0.15 + i * 0.05}s` }}
              >
                <GlassCard className="flex h-full items-center gap-4 rounded-[24px] p-5 transition-transform duration-300 group-hover:-translate-y-0.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                    <NavIcon name={item.icon} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {t(`nav.items.${item.label}`)}
                    </span>
                    {isPlanned(item) ? (
                      <span className="text-xs text-muted-foreground">
                        {t("home.plannedDay", { day: item.day })}
                      </span>
                    ) : null}
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden
                  />
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {t("home.units")}
        </h2>
        {user.units.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("home.noUnits")}</p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {user.units.map((unit) => (
              <li
                key={unit.unitId}
                className="flex items-center gap-2 rounded-2xl border border-border/70 bg-card/60 px-4 py-2.5 text-sm backdrop-blur"
              >
                <Building2 className="size-4 text-brand-orange" aria-hidden />
                <span className="font-medium">{unit.unitName}</span>
                <span className="text-muted-foreground">
                  ·{" "}
                  {unit.memberRole === "MANAGER" ? t("roles.UNIT_MANAGER") : t("roles.UNIT_STAFF")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function WelcomeSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8" aria-hidden>
      <div className="flex flex-col gap-3">
        <div className="h-4 w-24 animate-pulse rounded bg-foreground/10" />
        <div className="h-10 w-56 animate-pulse rounded-lg bg-foreground/10" />
      </div>
      <div className="h-28 animate-pulse rounded-[28px] bg-foreground/5" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-[24px] bg-foreground/5" />
        ))}
      </div>
    </div>
  );
}
