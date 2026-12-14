"use client";

import { useTranslations } from "next-intl";

import { SlaPolicies } from "./sla-policies";

export function Settings() {
  const t = useTranslations("admin.settings");
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
      </header>
      <SlaPolicies />
    </div>
  );
}
