import { reopenWorkOrder, verifyWorkOrder } from "@isg/api-client";
import { useState } from "react";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Segmented } from "@/components/segmented";
import { ifMatch } from "@/features/tasks/command";
import { useCommand } from "@/features/tasks/use-command";
import { tr } from "@/messages/tr";

import { verifyKeys } from "./keys";
import { ReopenForm } from "./reopen-form";
import type { WorkOrder } from "./verification-body";

type Decision = "verify" | "reopen";

/** Accept the repair and close the work order with its reports, or send it back with a reason. */
export function VerifyActions({ workOrder }: { workOrder: WorkOrder }) {
  const t = tr.isg.verify.actions;
  const [decision, setDecision] = useState<Decision>("verify");
  const command = useCommand(verifyKeys(workOrder));
  const headers = () => ({ headers: ifMatch(workOrder.version) });

  return (
    <>
      <Segmented<Decision>
        label={t.decision}
        value={decision}
        onChange={setDecision}
        options={[
          { value: "verify", label: t.tabs.verify },
          { value: "reopen", label: t.tabs.reopen },
        ]}
      />
      <FormAlert message={command.problem} />
      {decision === "verify" ? (
        <>
          <AppText color="textMuted">{t.verifyBody}</AppText>
          <Button
            label={t.verify}
            icon="checkmark-circle"
            busy={command.pending}
            onPress={() => void command.run(() => verifyWorkOrder(workOrder.id, headers()))}
          />
        </>
      ) : (
        <ReopenForm
          busy={command.pending}
          onSend={(reason) =>
            void command.run(() => reopenWorkOrder(workOrder.id, { reason }, headers()))
          }
        />
      )}
    </>
  );
}
