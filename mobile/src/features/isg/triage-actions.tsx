import type { Convert, ReportDetail } from "@isg/api-client";
import { useState } from "react";

import { Segmented } from "@/components/segmented";
import { tr } from "@/messages/tr";

import { ConvertForm } from "./convert-form";
import { LinkForm } from "./link-form";
import { RejectForm } from "./reject-form";

type Decision = "convert" | "link" | "reject";

type Props = {
  report: ReportDetail;
  busy: boolean;
  onConvert: (body: Convert) => void;
  onReject: (reason: string) => void;
  onLink: (workOrderId: string) => void;
};

/** The outcomes of triage for a report under review. */
export function TriageActions({ report, busy, onConvert, onReject, onLink }: Props) {
  const t = tr.isg.triage;
  const [decision, setDecision] = useState<Decision>("convert");
  return (
    <>
      <Segmented<Decision>
        label={t.decision}
        value={decision}
        onChange={setDecision}
        options={[
          { value: "convert", label: t.tabs.convert },
          { value: "link", label: t.tabs.link },
          { value: "reject", label: t.tabs.reject },
        ]}
      />
      {decision === "convert" ? (
        <ConvertForm report={report} busy={busy} onSend={onConvert} />
      ) : null}
      {decision === "link" ? <LinkForm busy={busy} onSend={onLink} /> : null}
      {decision === "reject" ? <RejectForm busy={busy} onSend={onReject} /> : null}
    </>
  );
}
