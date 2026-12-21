import { useListMyTeams } from "@isg/api-client";
import { useState } from "react";

import { Segmented } from "@/components/segmented";
import { tr } from "@/messages/tr";

import { AssignForm } from "./assign-form";
import { ReturnForm } from "./return-form";

type Step = "assign" | "return";

type Props = {
  unitId?: string;
  holder?: string;
  /** Already assigned: choosing again hands it to someone else. */
  reassign: boolean;
  busy: boolean;
  onAssign: (assigneeId: string) => void;
  onReturn: (reason: string) => void;
};

/** The manager's step on work nobody has started: assign it, or give it back to OHS. */
export function Manage({ unitId, holder, reassign, busy, onAssign, onReturn }: Props) {
  const t = tr.unit.manage;
  const [step, setStep] = useState<Step>("assign");
  const teams = useListMyTeams({ query: { staleTime: 30_000 } });
  const team = teams.data?.data.find((candidate) => candidate.unitId === unitId);
  const assignLabel = reassign ? t.reassign : t.assign;
  return (
    <>
      <Segmented<Step>
        label={t.step}
        value={step}
        onChange={setStep}
        options={[
          { value: "assign", label: assignLabel },
          { value: "return", label: t.return },
        ]}
      />
      {step === "assign" ? (
        <AssignForm
          team={{ data: team, loading: teams.isPending, failed: teams.isError }}
          holder={holder}
          label={assignLabel}
          busy={busy}
          onSend={onAssign}
        />
      ) : (
        <ReturnForm busy={busy} onSend={onReturn} />
      )}
    </>
  );
}
