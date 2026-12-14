"use client";

import { useListAdminSlaPolicies } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { SettingsSection } from "./settings-section";
import { SlaPolicyForm } from "./sla-policy-form";

/** The response and resolution time of each priority, saved one priority at a time. */
export function SlaPolicies() {
  const t = useTranslations("admin.settings");
  const result = useListAdminSlaPolicies();
  return (
    <SettingsSection title={t("sla.title")} description={t("sla.description")}>
      {result.isError ? (
        <p role="alert" className="pt-3 text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : result.isPending ? (
        <div className="mt-3 h-64 animate-pulse rounded-2xl bg-foreground/5" />
      ) : (
        <div className="divide-y divide-border/50">
          {(result.data.data ?? []).map((policy) => (
            <SlaPolicyForm key={policy.id} policy={policy} />
          ))}
        </div>
      )}
    </SettingsSection>
  );
}
