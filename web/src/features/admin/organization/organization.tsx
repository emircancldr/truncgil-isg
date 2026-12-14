"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { GlassTabs } from "@/components/liquid-glass";

import { CategoryTree } from "./categories/category-tree";
import { EquipmentList } from "./equipment/equipment-list";
import { UnitTree } from "./units/unit-tree";

/** The tabs, with their name in the URL so a refresh or a shared link opens the same one. */
const TABS = { units: "birimler", categories: "kategoriler", equipment: "ekipmanlar" } as const;
type Tab = keyof typeof TABS;
const TAB_IDS = Object.keys(TABS) as Tab[];

export function Organization() {
  const t = useTranslations("admin.organization");
  const router = useRouter();
  const pathname = usePathname();
  const slug = useSearchParams().get("sekme");
  const tab = TAB_IDS.find((id) => TABS[id] === slug) ?? "units";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t(`intro.${tab}`)}</p>
      </header>
      <div className="-mx-1 max-w-full overflow-x-auto px-1 py-1">
        <GlassTabs<Tab>
          aria-label={t("title")}
          value={tab}
          onValueChange={(next) =>
            router.replace(`${pathname}?sekme=${TABS[next]}`, { scroll: false })
          }
          options={TAB_IDS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
        />
      </div>
      {tab === "units" ? <UnitTree /> : null}
      {tab === "categories" ? <CategoryTree /> : null}
      {tab === "equipment" ? <EquipmentList /> : null}
    </div>
  );
}
