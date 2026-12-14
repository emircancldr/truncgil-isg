import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { Organization } from "./organization";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), search: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/yonetim/organizasyon",
  useSearchParams: () => navigation.search,
}));

const api = vi.hoisted(() => ({
  useListUnits: vi.fn(),
  useListCategories: vi.fn(),
  createUnit: vi.fn(),
  updateUnit: vi.fn(),
  activateUnit: vi.fn(),
  deactivateUnit: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
}));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const units = [
  { id: "bkm", code: "BKM", name: "Bakım", type: "DEPARTMENT", active: true, version: 3 },
  {
    id: "elk",
    code: "ELK",
    name: "Elektrik",
    type: "UNIT",
    active: true,
    version: 1,
    parentId: "bkm",
  },
  { id: "old", code: "OLD", name: "Eski Atölye", type: "UNIT", active: false, version: 5 },
];
const categories = [
  {
    id: "c1",
    code: "KBL",
    name: "Açık kablo",
    active: true,
    version: 2,
    defaultUnitId: "old",
    defaultPriority: "P1",
  },
];
const list = (data: unknown[]) => ({ data: { data }, isPending: false, isError: false });
const refused = (code: string, status = 422) =>
  new ApiError(status, { status, code, title: code } as ConstructorParameters<typeof ApiError>[1]);
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

allowDialogs();
beforeEach(() => {
  vi.clearAllMocks();
  navigation.search = new URLSearchParams();
  api.useListUnits.mockReturnValue(list(units));
  api.useListCategories.mockReturnValue(list(categories));
});
afterEach(cleanup);

describe("units", () => {
  it("keeps inactive units out of the list until they are asked for", () => {
    renderWithApp(<Organization />);
    const table = within(screen.getByRole("table"));
    expect(table.queryByText("Eski Atölye")).toBeNull();
    fireEvent.click(screen.getByLabelText("Pasifleri göster (1)"));
    expect(table.getByText("Eski Atölye")).toBeTruthy();
  });

  it("creates a sub unit under the row it was started from", async () => {
    api.createUnit.mockResolvedValue({ data: {} });
    renderWithApp(<Organization />);
    press("Bakım altına ekle");
    press("Oluştur");
    expect(screen.getByText("Geçerli bir kod yazın. Örnek: ELK-01")).toBeTruthy();
    expect(api.createUnit).not.toHaveBeenCalled();

    type(/^Kod$/, " MEK ");
    type(/^Ad$/, "Mekanik");
    press("Oluştur");
    await waitFor(() =>
      expect(api.createUnit).toHaveBeenCalledWith({
        code: "MEK",
        name: "Mekanik",
        type: "UNIT",
        parentId: "bkm",
      }),
    );
  });

  it("asks before deactivating and explains a refusal", async () => {
    api.deactivateUnit.mockRejectedValue(refused("UNIT_HAS_ACTIVE_CHILDREN"));
    renderWithApp(<Organization />);
    press("Bakım kaydını aç");
    press("Pasife al");
    expect(api.deactivateUnit).not.toHaveBeenCalled();
    press("Evet, pasife al");
    expect(await screen.findByText(/Önce onları pasife alın/)).toBeTruthy();
    expect(api.deactivateUnit).toHaveBeenCalledWith("bkm", { headers: { "If-Match": '"3"' } });
  });

  it("brings an inactive unit back", async () => {
    api.activateUnit.mockResolvedValue({ data: {} });
    renderWithApp(<Organization />);
    fireEvent.click(screen.getByLabelText("Pasifleri göster (1)"));
    press("Eski Atölye kaydını aç");
    press("Etkinleştir");
    await waitFor(() =>
      expect(api.activateUnit).toHaveBeenCalledWith("old", { headers: { "If-Match": '"5"' } }),
    );
  });

  it("shows what the other person saved after a conflict", async () => {
    api.updateUnit.mockRejectedValue(refused("VERSION_CONFLICT", 409));
    const { rerender } = renderWithApp(<Organization />);
    press("Bakım kaydını aç");
    type(/^Ad$/, "Benim adım");
    press("Kaydet");
    expect(await screen.findByText(/başka biri tarafından değiştirildi/)).toBeTruthy();

    api.useListUnits.mockReturnValue(list([{ ...units[0], name: "Bakım Müdürlüğü", version: 4 }]));
    rerender(<Organization />);
    expect(screen.getByLabelText<HTMLInputElement>(/^Ad$/).value).toBe("Bakım Müdürlüğü");
    expect(screen.getByText(/başka biri tarafından değiştirildi/)).toBeTruthy();
  });
});

describe("categories", () => {
  beforeEach(() => {
    navigation.search = new URLSearchParams("sekme=kategoriler");
  });

  it("marks a suggested unit that is no longer active and can clear it", async () => {
    api.updateCategory.mockResolvedValue({ data: {} });
    renderWithApp(<Organization />);
    press("Açık kablo kaydını aç");
    expect(screen.getByRole("option", { name: "Eski Atölye (pasif)" })).toBeTruthy();
    type(/^Önerilen birim$/, "");
    press("Kaydet");
    await waitFor(() =>
      expect(api.updateCategory).toHaveBeenCalledWith(
        "c1",
        { name: "Açık kablo", defaultUnitId: undefined, defaultPriority: "P1" },
        { headers: { "If-Match": '"2"' } },
      ),
    );
  });
});
