"use client";

import { useListAdminSlaPolicies } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { GlassCard } from "@/components/liquid-glass";

import { SlaPolicyForm } from "./sla-policy-form";

/** The response and resolution time of each priority, saved one priority at a time. */
export function SlaPolicies() {
  const t = useTranslations("admin.settings");
  const result = useListAdminSlaPolicies();
  return (
    <GlassCard className="animate-rise-in rounded-[28px] p-5 sm:p-6">
      <section aria-labelledby="sla-title" className="flex flex-col gap-1">
        <h2 id="sla-title" className="text-lg font-semibold">
          {t("sla.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("sla.description")}</p>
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
      </section>
    </GlassCard>
  );
}
