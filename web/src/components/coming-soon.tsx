import { ArrowLeft, Hammer } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { GlassCard } from "@/components/liquid-glass";
import { ALL_ITEMS } from "@/features/navigation/menu";
import { NavIcon } from "@/features/navigation/components/nav-icon";

/** Placeholder for a screen built on a later plan day; the menu and route guard already work. */
export function ComingSoon({ href }: { href: string }) {
  const t = useTranslations();
  const item = ALL_ITEMS.find((i) => i.href === href);
  if (!item) {
    throw new Error(`No menu entry for ${href}`);
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex animate-rise-in items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-red to-brand-orange text-white shadow-md">
          <NavIcon name={item.icon} className="size-5" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">{t(`nav.items.${item.label}`)}</h1>
      </div>
      <GlassCard className="animate-rise-in rounded-[28px] p-8 [animation-delay:120ms]">
        <div className="flex flex-col items-start gap-4">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Hammer className="size-6" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold">{t("placeholder.title")}</h2>
          <p className="max-w-prose text-muted-foreground">
            {t("placeholder.body", { day: item.day })}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t("placeholder.back")}
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
