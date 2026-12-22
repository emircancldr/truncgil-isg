import { useState } from "react";

import { Segmented } from "@/components/segmented";
import { tr } from "@/messages/tr";

import { LinkForm } from "./link-form";
import { RejectForm } from "./reject-form";

type Decision = "link" | "reject";

type Props = {
  busy: boolean;
  onReject: (reason: string) => void;
  onLink: (workOrderId: string) => void;
};

/** The outcomes of triage for a report under review. */
export function TriageActions({ busy, onReject, onLink }: Props) {
  const t = tr.isg.triage;
  const [decision, setDecision] = useState<Decision>("link");
  return (
    <>
      <Segmented<Decision>
        label={t.decision}
        value={decision}
        onChange={setDecision}
        options={[
          { value: "link", label: t.tabs.link },
          { value: "reject", label: t.tabs.reject },
        ]}
      />
      {decision === "link" ? (
        <LinkForm busy={busy} onSend={onLink} />
      ) : (
        <RejectForm busy={busy} onSend={onReject} />
      )}
    </>
  );
}
