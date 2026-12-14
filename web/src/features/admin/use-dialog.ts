import { useState } from "react";

/**
 * The one dialog of an admin screen. It keeps its content while it closes, so the pane does not
 * empty as it fades; `turn` gives every opening a fresh form.
 */
export function useDialog<Content>() {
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

export type DialogControl<Content> = ReturnType<typeof useDialog<Content>>;
