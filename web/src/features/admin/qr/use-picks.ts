import { useState } from "react";

/** The API prints at most this many labels in one file, 24 to an A4 page. */
export const MAX_LABELS = 240;
const PER_PAGE = 24;

export const pagesFor = (labels: number) => Math.ceil(labels / PER_PAGE);

/** Only records in use that have a code can get a label. */
export const isPrintable = (record: { active?: boolean; qrCode?: string }) =>
  Boolean(record.active && record.qrCode);

/** Records ticked for printing; they stay ticked while the list is searched and paged. */
export function usePicks() {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  return {
    ids,
    has: (id: string) => ids.has(id),
    set: (changed: readonly string[], picked: boolean) =>
      setIds((old) => {
        const next = new Set(old);
        changed.forEach((id) => (picked ? next.add(id) : next.delete(id)));
        return next;
      }),
    clear: () => setIds(new Set()),
  };
}

export type Picks = ReturnType<typeof usePicks>;
