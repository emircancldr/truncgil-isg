import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { UnitWork } from "./unit-work";

const api = vi.hoisted(() => ({
  searchWorkOrders: vi.fn(),
  getWorkOrder: vi.fn(),
  assignWorkOrder: vi.fn(),
  returnWorkOrder: vi.fn(),
}));
const loaded = (data: unknown) => ({
  data: { data },
  isPending: false,
  isError: false,
  isSuccess: true,
  error: null,
});

const team = {
  unitId: "u1",
  unitCode: "YNG",
  unitName: "Yangın",
  members: [
    { userId: "m1", fullName: "Selin Kara", memberRole: "MANAGER", activeWorkOrders: 0 },
    { userId: "s1", fullName: "Ali Demir", title: "Teknisyen", activeWorkOrders: 3 },
    { userId: "s2", fullName: "Ece Yıldız", title: "Teknisyen", activeWorkOrders: 1 },
  ],
};
let teams: unknown[] = [team];
let teamsFail = false;
const failed = { isPending: false, isError: true, isSuccess: false, error: new Error("404") };

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useListMyTeams: () => (teamsFail ? failed : loaded(teams)),
    useSearchWorkOrders: (params: unknown) => api.searchWorkOrders(params),
    useGetWorkOrder: (id: string) => api.getWorkOrder(id),
    assignWorkOrder: api.assignWorkOrder,
    returnWorkOrder: api.returnWorkOrder,
  };
});

const open = {
  id: "w1",
  woNo: "IE-2026-000011",
  title: "Yangın dolabı kapağı kırık",
  status: "OPEN",
  priority: "P2",
  unitId: "u1",
  responseDueAt: "2026-12-12T15:00:00Z",
};
const assigned = {
  id: "w2",
  woNo: "IE-2026-000012",
  title: "Söndürücü basıncı düşük",
  status: "ASSIGNED",
  priority: "P3",
  unitId: "u1",
  assigneeId: "s1",
  responseDueAt: "2026-12-13T09:00:00Z",
};
const list = (...content: object[]) =>
  loaded({ content, totalElements: content.length, number: 0, size: 20 });
const ETAG = { headers: { "If-Match": '"4"' } };

const row = (title: string) => screen.getByRole("article", { name: title });

beforeAll(allowDialogs);
beforeEach(() => {
  teams = [team];
  teamsFail = false;
  api.searchWorkOrders.mockReturnValue(list(open, assigned));
  api.getWorkOrder.mockImplementation((id: string) =>
    loaded({ ...(id === "w1" ? open : assigned), version: 4 }),
  );
  api.assignWorkOrder.mockResolvedValue({ data: {} });
  api.returnWorkOrder.mockResolvedValue({ data: {} });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("UnitWork", () => {
  it("shows how much open work each member carries", () => {
    renderWithApp(<UnitWork />);

    const members = within(screen.getByRole("list", { name: "Yangın" }));
    expect(members.getByText("Ali Demir")).toBeDefined();
    expect(members.getByText("3 aktif iş")).toBeDefined();
    expect(members.getByText("Boşta")).toBeDefined();
  });

  it("lists work waiting for assignment first, then the other states by tab", () => {
    renderWithApp(<UnitWork />);

    expect(api.searchWorkOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: ["OPEN"], sort: ["responseDueAt,asc"] }),
    );
    expect(within(row(assigned.title)).getByText("Sorumlu: Ali Demir")).toBeDefined();
    expect(within(row(open.title)).getByText("Henüz atanmadı")).toBeDefined();

    fireEvent.click(screen.getByRole("radio", { name: "Çalışılıyor" }));

    expect(api.searchWorkOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: ["IN_PROGRESS", "ON_HOLD"],
        sort: ["resolutionDueAt,asc"],
      }),
    );
  });

  it("assigns the work with the version it read", async () => {
    renderWithApp(<UnitWork />);

    fireEvent.click(within(row(open.title)).getByRole("button", { name: "Ata" }));
    const dialog = await screen.findByRole("dialog", { name: "İşi ata" });
    const submit = within(dialog).getByRole("button", { name: "Ata" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    fireEvent.click(within(dialog).getByRole("radio", { name: /Ece Yıldız/ }));
    fireEvent.click(submit);

    await waitFor(() =>
      expect(api.assignWorkOrder).toHaveBeenCalledWith("w1", { assigneeId: "s2" }, ETAG),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("does not offer the current assignee when reassigning", async () => {
    renderWithApp(<UnitWork />);

    fireEvent.click(within(row(assigned.title)).getByRole("button", { name: "Yeniden ata" }));
    const dialog = await screen.findByRole("dialog", { name: "Yeniden ata" });

    const holder = within(dialog).getByRole("radio", { name: /Ali Demir/ }) as HTMLInputElement;
    expect(holder.disabled).toBe(true);
    expect(within(dialog).getByText("Şu an bu kişide")).toBeDefined();
  });

  it("keeps the dialog open and explains a refused assignment", async () => {
    api.assignWorkOrder.mockRejectedValue(
      new ApiError(422, { status: 422, code: "INVALID_ASSIGNEE" }),
    );
    renderWithApp(<UnitWork />);

    fireEvent.click(within(row(open.title)).getByRole("button", { name: "Ata" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("radio", { name: /Ali Demir/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Ata" }));

    expect(await within(dialog).findByRole("alert")).toBeDefined();
    expect(within(dialog).getByText(/yalnızca birimin aktif bir üyesine atanabilir/)).toBeDefined();
  });

  it("returns the work to OHS only with a reason", async () => {
    renderWithApp(<UnitWork />);

    fireEvent.click(within(row(assigned.title)).getByRole("button", { name: "İade et" }));
    const dialog = await screen.findByRole("dialog", { name: "İSG'ye iade et" });
    fireEvent.click(within(dialog).getByRole("button", { name: "İade et" }));
    expect(within(dialog).getByText("Gerekçe yazın.")).toBeDefined();
    expect(api.returnWorkOrder).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText("İade gerekçesi"), {
      target: { value: "Dolap tesis yönetiminin sorumluluğunda." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "İade et" }));

    await waitFor(() =>
      expect(api.returnWorkOrder).toHaveBeenCalledWith(
        "w2",
        { reason: "Dolap tesis yönetiminin sorumluluğunda." },
        ETAG,
      ),
    );
  });

  it("offers no action once the work is started", () => {
    api.searchWorkOrders.mockReturnValue(
      list({ ...assigned, id: "w3", status: "IN_PROGRESS", title: "Acil çıkış lambası" }),
    );
    renderWithApp(<UnitWork />);

    expect(within(row("Acil çıkış lambası")).queryByRole("button")).toBeNull();
  });

  it("says the team did not load instead of claiming the unit has no staff", async () => {
    teamsFail = true;
    renderWithApp(<UnitWork />);

    expect(screen.getByRole("alert").textContent).toMatch(/Ekip bilgisi yüklenemedi/);
    fireEvent.click(within(row(open.title)).getByRole("button", { name: "Ata" }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText(/Ekip bilgisi yüklenemedi/)).toBeDefined();
    expect(within(dialog).queryByText(/atanabilecek aktif personel yok/)).toBeNull();
  });

  it("explains an empty desk to a manager without a unit", () => {
    teams = [];
    renderWithApp(<UnitWork />);

    expect(screen.getByText(/Yönettiğiniz aktif bir birim yok/)).toBeDefined();
    expect(screen.queryByRole("article")).toBeNull();
  });
});
