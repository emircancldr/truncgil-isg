"use client";

import { useGetCompany } from "@isg/api-client";

import { useHydrated } from "@/lib/use-hydrated";

import { CompanyLogo } from "./company-logo";

/** The company this installation belongs to, under the product's logo; nothing until it is set. */
export function CompanyBadge() {
  const company = useGetCompany({ query: { staleTime: 10 * 60_000 } }).data?.data;
  // The settings page asks for the company too, and its answer may come before React reaches here.
  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!company?.name && !company?.logoVersion) return null;
  return (
    <div className="flex min-w-0 animate-rise-in items-center gap-2.5 px-2">
      <CompanyLogo company={company} className="max-h-8 max-w-24" />
      {company.name ? (
        <span className="line-clamp-2 min-w-0 text-xs font-medium text-muted-foreground">
          {company.name}
        </span>
      ) : null}
    </div>
  );
}
