import { Ionicons } from "@expo/vector-icons";
import {
  assignWorkOrder,
  getGetReportQueryKey,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getListMyTeamsQueryKey,
  getSearchWorkOrdersQueryKey,
  holdWorkOrder,
  resolveWorkOrder,
  resumeWorkOrder,
  returnWorkOrder,
  startWorkOrder,
} from "@isg/api-client";
import { assignable } from "@isg/api-client/workorder";
import { useState, type ComponentProps } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Segmented } from "@/components/segmented";
import { useUser } from "@/features/auth/auth-provider";
import { canAssign } from "@/features/auth/stage";
import { Manage } from "@/features/unit/manage";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import { ifMatch } from "./command";
import { HoldForm } from "./hold-form";
import { ResolveForm } from "./resolve-form";
import type { Task } from "./task-body";
import { useCommand } from "./use-command";

type Step = "resolve" | "hold";

/** What a command on a task changes: the task, its history and lists, its reports, team load. */
export function taskKeys(task: Task) {
  return [
    getGetWorkOrderQueryKey(task.id),
    getGetWorkOrderTimelineQueryKey(task.id),
    getSearchWorkOrdersQueryKey(),
    getListMyTeamsQueryKey(),
    ...(task.reports ?? []).flatMap((r) => (r.reportId ? [getGetReportQueryKey(r.reportId)] : [])),
  ];
}

/**
 * The next step on a task, by its state: start it (the assignee only), put it on hold with a
 * reason or resume it (the assignee or the unit manager), and finish it with photos taken after
 * the repair and a note (the assignee only). The unit manager assigns work not yet started, or
 * returns it to OHS. Each command carries the version the user saw.
 */
export function TaskActions({ task }: { task: Task }) {
  const t = tr.tasks.actions;
  const user = useUser();
  const mine = Boolean(user?.id) && task.assigneeId === user?.id;
  // The unit manager hands out work nobody has started yet, or gives it back to OHS.
  const manage = Boolean(user && canAssign(user)) && assignable(task.status);
  const command = useCommand(taskKeys(task));
  const headers = () => ({ headers: ifMatch(task.version) });

  let body;
  switch (task.status) {
    case "ASSIGNED":
      body = mine ? (
        <>
          <AppText color="textMuted">{t.startBody}</AppText>
          <Button
            label={t.start}
            icon="play"
            busy={command.pending}
            onPress={() => void command.run(() => startWorkOrder(task.id, headers()))}
          />
        </>
      ) : manage ? null : (
        <Note text={t.notYours} />
      );
      break;
    case "IN_PROGRESS":
      body = (
        <Working
          mine={mine}
          busy={command.pending}
          onResolve={(resolve) =>
            void command.run(() => resolveWorkOrder(task.id, resolve, headers()))
          }
          onHold={(hold) => void command.run(() => holdWorkOrder(task.id, hold, headers()))}
        />
      );
      break;
    case "ON_HOLD":
      body = (
        <>
          <AppText color="textMuted">{t.resumeBody}</AppText>
          <Button
            label={t.resume}
            icon="play"
            busy={command.pending}
            onPress={() => void command.run(() => resumeWorkOrder(task.id, headers()))}
          />
        </>
      );
      break;
    case "RESOLVED":
      body = <Note icon="hourglass" text={t.resolved} />;
      break;
    case "CLOSED":
      body = <Note icon="checkmark-circle" text={t.closed} />;
      break;
    default:
      body = manage ? null : <Note text={t.nothing} />;
  }

  return (
    <View style={styles.column}>
      <FormAlert message={command.problem} />
      {body}
      {manage ? (
        <Manage
          // A new holder starts a fresh choice.
          key={`${task.status}-${task.assigneeId}`}
          unitId={task.unitId}
          holder={task.assigneeId}
          reassign={task.status === "ASSIGNED"}
          busy={command.pending}
          onAssign={(assigneeId) =>
            void command.run(() => assignWorkOrder(task.id, { assigneeId }, headers()))
          }
          onReturn={(reason) =>
            void command.run(() => returnWorkOrder(task.id, { reason }, headers()))
          }
        />
      ) : null}
    </View>
  );
}

type WorkingProps = {
  mine: boolean;
  busy: boolean;
  onResolve: ComponentProps<typeof ResolveForm>["onSend"];
  onHold: ComponentProps<typeof HoldForm>["onSend"];
};

/** Work under way: finish it or put it on hold. Starts at "finish" each time work resumes. */
function Working({ mine, busy, onResolve, onHold }: WorkingProps) {
  const t = tr.tasks.actions;
  const [step, setStep] = useState<Step>("resolve");
  return (
    <>
      {mine ? (
        <Segmented<Step>
          label={t.step}
          value={step}
          onChange={setStep}
          options={[
            { value: "resolve", label: t.tabs.resolve },
            { value: "hold", label: t.tabs.hold },
          ]}
        />
      ) : null}
      {mine && step === "resolve" ? (
        <ResolveForm busy={busy} onSend={onResolve} />
      ) : (
        <HoldForm busy={busy} onSend={onHold} />
      )}
    </>
  );
}

function Note({ icon, text }: { icon?: keyof typeof Ionicons.glyphMap; text: string }) {
  const colors = useColors();
  return (
    <View style={styles.note}>
      {icon ? <Ionicons name={icon} size={20} color={colors.textMuted} /> : null}
      <AppText color="textMuted" style={styles.noteText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { gap: spacing.lg },
  note: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  noteText: { flex: 1 },
});
