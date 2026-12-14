import { useCallback, useState } from "react";

/**
 * Users picked for a bulk change: some rows, which may span pages, or everyone the current
 * filter matches.
 */
export type Selection = { kind: "ids"; ids: ReadonlySet<string> } | { kind: "filter" };

const NONE: Selection = { kind: "ids", ids: new Set() };

export function useSelection() {
  const [selection, setSelection] = useState<Selection>(NONE);

  const clear = useCallback(() => setSelection(NONE), []);

  /** Ticking a row off "everyone" leaves the rest of the visible page picked. */
  const set = (ids: readonly string[], picked: boolean, visible: readonly string[]) =>
    setSelection((current) => {
      const next = new Set(current.kind === "ids" ? current.ids : visible);
      ids.forEach((id) => (picked ? next.add(id) : next.delete(id)));
      return { kind: "ids", ids: next };
    });

  return {
    selection,
    has: (id: string) => selection.kind === "filter" || selection.ids.has(id),
    set,
    selectAll: () => setSelection({ kind: "filter" }),
    clear,
  };
}

export type SelectionState = ReturnType<typeof useSelection>;
