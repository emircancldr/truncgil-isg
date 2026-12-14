type Node = { id?: string; parentId?: string; name?: string };

export type Placed<T> = { item: T; depth: number };

/**
 * Orders a flat list as its tree reads: every record right under its parent, siblings by name.
 * A record whose parent is not in the list (a hidden inactive one) becomes a root.
 */
export function asTree<T extends Node>(items: readonly T[]): Placed<T>[] {
  const ids = new Set(items.map((item) => item.id));
  const children = new Map<string | undefined, T[]>();
  for (const item of items) {
    const parent = ids.has(item.parentId) ? item.parentId : undefined;
    children.set(parent, [...(children.get(parent) ?? []), item]);
  }
  const place = (parent: string | undefined, depth: number): Placed<T>[] =>
    (children.get(parent) ?? [])
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "tr"))
      .flatMap((item) => [{ item, depth }, ...(item.id ? place(item.id, depth + 1) : [])]);
  return place(undefined, 0);
}
