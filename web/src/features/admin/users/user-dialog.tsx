"use client";

import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

import { useDialog, type DialogControl } from "../use-dialog";
import { BulkAssignForm, type Target } from "./bulk-assign-form";
import { CreateUserForm } from "./create-user-form";
import { TemporaryPassword, type Issued } from "./temporary-password";
import { UserDetails } from "./user-details";

type Content =
  | { kind: "create" }
  | { kind: "details"; id: string }
  | { kind: "assign"; target: Target }
  | { kind: "password"; issued: Issued };

export const useUserDialog = () => useDialog<Content>();

export function UserDialog({
  dialog: { state, show, close },
  onAssigned,
}: {
  dialog: DialogControl<Content>;
  onAssigned: (affected: number) => void;
}) {
  const content = state?.content;
  const issue = (issued: Issued) => show({ kind: "password", issued });
  return (
    <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
      <GlassDialogContent>
        {content?.kind === "create" ? (
          <CreateUserForm key={state?.turn} onCreated={issue} />
        ) : content?.kind === "details" ? (
          <UserDetails key={state?.turn} id={content.id} onReset={issue} />
        ) : content?.kind === "assign" ? (
          <BulkAssignForm
            key={state?.turn}
            target={content.target}
            onDone={(affected) => {
              close();
              onAssigned(affected);
            }}
          />
        ) : content?.kind === "password" ? (
          <TemporaryPassword key={state?.turn} issued={content.issued} />
        ) : null}
      </GlassDialogContent>
    </GlassDialog>
  );
}
