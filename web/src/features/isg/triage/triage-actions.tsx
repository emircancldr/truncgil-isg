"use client";

import type { ReportDetail } from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { GlassTabs } from "@/components/liquid-glass";

import { ConvertForm } from "./convert-form";
import { LinkForm } from "./link-form";
import { RejectForm } from "./reject-form";

/** The report a triage form acts on, with the version its command must send. */
export type TriageTarget = Pick<ReportDetail, "description" | "categoryId" | "version"> & {
  id: string;
};

type Decision = "convert" | "link" | "reject";

/** The three outcomes of triage for a report under review. */
export function TriageActions({ report }: { report: TriageTarget }) {
  const t = useTranslations("isg.triage");
  const [decision, setDecision] = useState<Decision>("convert");

  return (
    <div className="flex flex-col gap-4">
      <GlassTabs<Decision>
        aria-label={t("decision")}
        value={decision}
        onValueChange={setDecision}
        size="md"
        className="w-full [&>*]:flex-1"
        options={[
          { value: "convert", label: t("tabs.convert") },
          { value: "link", label: t("tabs.link") },
          { value: "reject", label: t("tabs.reject") },
        ]}
      />
      {decision === "convert" ? <ConvertForm report={report} /> : null}
      {decision === "link" ? <LinkForm report={report} /> : null}
      {decision === "reject" ? <RejectForm report={report} /> : null}
    </div>
  );
}
