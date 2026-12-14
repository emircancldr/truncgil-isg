"use client";

import { useState } from "react";

import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

import { BulkAssignForm, type Target } from "./bulk-assign-form";
import { CreateUserForm } from "./create-user-form";
import { TemporaryPassword, type Issued } from "./temporary-password";
import { UserDetails } from "./user-details";

type Content =
  | { kind: "create" }
  | { kind: "details"; id: string }
  | { kind: "assign"; target: Target }
  | { kind: "password"; issued: Issued };

/**
 * The one dialog of the user list. It keeps its content while it closes, so the pane does not
 * empty as it fades; `turn` gives every opening a fresh form.
 */
export function useUserDialog() {
  const [state, setState] = useState<{ content: Content; open: boolean; turn: number } | null>(
    null,
  );
  return {
    state,
    show: (content: Content) =>
      setState((old) => ({ content, open: true, turn: (old?.turn ?? 0) + 1 })),
    close: () => setState((old) => (old ? { ...old, open: false } : null)),
  };
}

export function UserDialog({
  dialog: { state, show, close },
  onAssigned,
}: {
  dialog: ReturnType<typeof useUserDialog>;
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
