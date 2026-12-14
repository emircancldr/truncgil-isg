"use client";

import { getGetCompanyLogoUrl, resolveUrl, type CompanyView } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/** The uploaded logo, or nothing. The version in the address lets the browser cache it. */
export function CompanyLogo({ company, className }: { company: CompanyView; className?: string }) {
  const t = useTranslations("company");
  if (!company.logoVersion) return null;
  return (
    // White behind it in the dark theme too: logos are drawn for paper.
    // eslint-disable-next-line @next/next/no-img-element -- served by the API with the session
    <img
      src={`${resolveUrl(getGetCompanyLogoUrl())}?v=${company.logoVersion}`}
      alt={t("logo", { name: company.name ?? t("unnamed") })}
      className={cn("shrink-0 object-contain dark:rounded-md dark:bg-white dark:p-1", className)}
    />
  );
}
