"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { itemFor, type MenuSection } from "../menu";
import { NavIcon } from "./nav-icon";

/** The menu entries the user may open, grouped by section; the current screen is marked. */
export function SidebarNav({
  sections,
  onNavigate,
}: {
  sections: MenuSection[];
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const current = itemFor(pathname)?.href;

  return (
    <nav aria-label={t("label")} className="flex flex-col gap-5">
      {sections.map((section, s) => (
        <div key={section.id} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground/80 uppercase">
            {t(`sections.${section.id}`)}
          </p>
          {section.items.map((item, i) => {
            const active = item.href === current;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200",
                  "animate-rise-in hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                  active
                    ? "bg-primary/10 text-primary-text hover:bg-primary/15 dark:bg-primary/15"
                    : "text-foreground/75 hover:text-foreground",
                )}
                style={{ animationDelay: `${0.15 + s * 0.08 + i * 0.03}s` }}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-brand-red to-brand-orange transition-all duration-300",
                    active ? "opacity-100" : "scale-y-0 opacity-0",
                  )}
                />
                <NavIcon
                  name={item.icon}
                  className={cn(
                    "size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110",
                    active
                      ? "text-primary-text"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                <span className="truncate">{t(`items.${item.label}`)}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
