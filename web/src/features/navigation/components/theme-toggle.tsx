"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const ORDER = ["light", "dark", "system"] as const;
const ICONS = { light: Sun, dark: Moon, system: Monitor };
const subscribe = () => () => {};

/** Light, dark or the system's choice; the theme is unknown until the page has hydrated. */
export function ThemeToggle() {
  const t = useTranslations("user");
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const current = (
    mounted && ORDER.includes(theme as never) ? theme : "system"
  ) as (typeof ORDER)[number];
  const Icon = ICONS[current];
  const nextTheme = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={`${t("theme")}: ${t(current)}`}
      title={`${t("theme")}: ${t(current)}`}
      className="grid size-10 place-items-center rounded-xl text-foreground/80 transition-colors hover:bg-foreground/5"
    >
      <Icon className="size-5 animate-in fade-in spin-in-45" key={current} aria-hidden />
    </button>
  );
}
