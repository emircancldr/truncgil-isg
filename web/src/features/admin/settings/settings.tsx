"use client";

import { useListSettings, type SettingView } from "@isg/api-client";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AiMode } from "./ai-mode";
import { CompanyLogoField } from "./company-logo-field";
import { CompanyName } from "./company-name";
import { SettingSwitch } from "./setting-switch";
import { SettingsSection } from "./settings-section";
import { SlaPolicies } from "./sla-policies";

/** Company, notification channels, due times and AI (FR-YNT-05). */
export function Settings() {
  const t = useTranslations("admin.settings");
  const result = useListSettings();
  /** Shows a setting once it is loaded; one this server does not know is left out. */
  const show = (key: string, render: (setting: SettingView) => ReactNode) => {
    if (result.isPending)
      return <div className="my-3 h-12 animate-pulse rounded-2xl bg-foreground/5" />;
    const setting = result.data?.data.find((s) => s.key === key);
    return setting ? render(setting) : null;
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
      </header>
      {result.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : (
        <>
          <SettingsSection title={t("company.title")} description={t("company.description")}>
            <div className="flex flex-col gap-5 pt-3">
              {show("company.name", (setting) => (
                <CompanyName setting={setting} />
              ))}
              <CompanyLogoField />
            </div>
          </SettingsSection>
          <SettingsSection title={t("channels.title")} description={t("channels.description")}>
            <div className="divide-y divide-border/50">
              {show("notification.push.enabled", (setting) => (
                <SettingSwitch
                  setting={setting}
                  label={t("channels.push")}
                  hint={t("channels.pushHint")}
                />
              ))}
              {show("notification.email.enabled", (setting) => (
                <SettingSwitch
                  setting={setting}
                  label={t("channels.email")}
                  hint={t("channels.emailHint")}
                />
              ))}
            </div>
          </SettingsSection>
        </>
      )}
      <SlaPolicies />
      {result.isError ? null : (
        <SettingsSection title={t("ai.title")} description={t("ai.description")}>
          {show("ai.mode", (setting) => (
            <AiMode setting={setting} />
          ))}
        </SettingsSection>
      )}
    </div>
  );
}
