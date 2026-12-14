import { describe, expect, it } from "vitest";

import { asTree } from "./tree";

const read = (items: Parameters<typeof asTree>[0]) =>
  asTree(items).map(({ item, depth }) => `${"-".repeat(depth)}${item.name}`);

describe("asTree", () => {
  it("puts records under their parent, siblings in Turkish order", () => {
    expect(
      read([
        { id: "z", name: "Zemin" },
        { id: "c2", parentId: "b", name: "Işık" },
        { id: "c1", parentId: "b", name: "Çatı" },
        { id: "b", name: "Bakım" },
        { id: "d", parentId: "c1", name: "Ekip" },
      ]),
    ).toEqual(["Bakım", "-Çatı", "--Ekip", "-Işık", "Zemin"]);
  });

  it("shows a record whose parent is hidden as a root instead of losing it", () => {
    expect(read([{ id: "a", parentId: "hidden", name: "Pano" }])).toEqual(["Pano"]);
  });
});
