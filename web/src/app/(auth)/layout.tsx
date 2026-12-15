import { BellRing, Camera, ChartNoAxesCombined } from "lucide-react";
import { useTranslations } from "next-intl";

import { Backdrop } from "@/components/brand/backdrop";
import { Logo } from "@/components/brand/logo";

const HIGHLIGHTS = [
  { key: "report", icon: Camera },
  { key: "track", icon: BellRing },
  { key: "measure", icon: ChartNoAxesCombined },
] as const;

export default function AuthLayout({ children }: LayoutProps<"/">) {
  const t = useTranslations();
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Backdrop />
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8">
        <section className="hidden flex-col gap-10 lg:flex">
          <Logo size="lg" tagline />
          <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight text-balance text-foreground/90">
            {t("app.description")}
          </p>
          <ul className="flex max-w-md flex-col gap-4">
            {HIGHLIGHTS.map(({ key, icon: Icon }, i) => (
              <li
                key={key}
                className="flex animate-rise-in items-start gap-3.5"
                style={{ animationDelay: `${0.9 + i * 0.12}s` }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card/70 text-primary-text shadow-sm ring-1 ring-border/70 backdrop-blur">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="pt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`auth.login.highlights.${key}`)}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="flex w-full flex-col items-center gap-6 lg:items-stretch">
          <div className="lg:hidden">
            <Logo size="md" tagline />
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
