import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { codeFrom, grouped } from "./role-terms";
import { Roles } from "./roles";

const api = vi.hoisted(() => ({
  useListRoles: vi.fn(),
  useListPermissions: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
}));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const permissions = [
  { code: "admin.users", description: "Kullanıcı yönetimi" },
  { code: "audit.read", description: "Denetim kaydını görüntüleme" },
  { code: "report.create", description: "Bildirim oluşturma" },
  { code: "workorder.read.all", description: "Tüm iş emirlerini görüntüleme" },
];
const roles = [
  {
    id: "sys",
    code: "EXECUTIVE",
    name: "Üst yönetim",
    system: true,
    permissions: ["report.create", "workorder.read.all"],
    version: 0,
  },
  {
    id: "own",
    code: "DENETCI",
    name: "Denetçi",
    system: false,
    permissions: ["audit.read"],
    version: 4,
  },
];
const list = (data: unknown[]) => ({
  data: { data },
  isPending: false,
  isError: false,
  isSuccess: true,
});
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const tick = (name: string) => fireEvent.click(screen.getByRole("checkbox", { name }));
const field = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);

allowDialogs();
beforeEach(() => {
  api.useListRoles.mockReturnValue(list(roles));
  api.useListPermissions.mockReturnValue(list(permissions));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Roles", () => {
  it("lists the customer's own roles before the built-in ones", () => {
    renderWithApp(<Roles />);
    const [, first, second] = screen.getAllByRole("row");
    expect(within(first!).getByText("Denetçi")).toBeDefined();
    expect(within(first!).getByText("Özel")).toBeDefined();
    expect(within(second!).getByText("Hazır")).toBeDefined();
  });

  it("creates a role whose code follows its name", async () => {
    api.createRole.mockResolvedValue({ data: {} });
    renderWithApp(<Roles />);
    press("Yeni rol");
    press("Oluştur");
    expect(screen.getByText("En az bir izin seçin.")).toBeDefined();
    expect(api.createRole).not.toHaveBeenCalled();

    fireEvent.change(field(/^Ad$/), { target: { value: "Vardiya Şefi" } });
    expect(field(/^Kod$/).value).toBe("VARDIYA_SEFI");
    tick("Tüm iş emirlerini görüntüleme");
    press("Oluştur");
    await waitFor(() =>
      expect(api.createRole).toHaveBeenCalledWith({
        code: "VARDIYA_SEFI",
        name: "Vardiya Şefi",
        permissions: ["workorder.read.all"],
      }),
    );
  });

  it("keeps a code someone wrote themselves", () => {
    renderWithApp(<Roles />);
    press("Yeni rol");
    fireEvent.change(field(/^Kod$/), { target: { value: "sef" } });
    fireEvent.change(field(/^Ad$/), { target: { value: "Vardiya Şefi" } });
    expect(field(/^Kod$/).value).toBe("SEF");
  });

  it("shows a built-in role read-only and starts a new one from it", () => {
    renderWithApp(<Roles />);
    press("Üst yönetim rolünü aç");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("Tüm iş emirlerini görüntüleme")).toBeDefined();
    expect(screen.queryByText("Denetim kaydını görüntüleme")).toBeNull();

    press("Örnek alıp yeni rol oluştur");
    const ticked = screen.getAllByRole<HTMLInputElement>("checkbox").filter((box) => box.checked);
    expect(ticked).toHaveLength(2);
    expect(field(/^Ad$/).value).toBe("");
  });

  it("saves a custom role and shows the other person's version after a conflict", async () => {
    const problem = { status: 409, code: "VERSION_CONFLICT" };
    api.updateRole.mockRejectedValue(
      new ApiError(409, problem as ConstructorParameters<typeof ApiError>[1]),
    );
    const { rerender } = renderWithApp(<Roles />);
    press("Denetçi rolünü aç");
    tick("Bildirim oluşturma");
    press("Kaydet");
    expect(await screen.findByText(/başka biri tarafından değiştirildi/)).toBeDefined();
    expect(api.updateRole).toHaveBeenCalledWith(
      "own",
      { name: "Denetçi", permissions: ["audit.read", "report.create"] },
      { headers: { "If-Match": '"4"' } },
    );

    const theirs = { ...roles[1], name: "İç denetçi", permissions: ["admin.users"], version: 5 };
    api.useListRoles.mockReturnValue(list([theirs]));
    rerender(<Roles />);
    expect(field(/^Ad$/).value).toBe("İç denetçi");
    expect(field(/^Kullanıcı yönetimi$/).checked).toBe(true);
    expect(field(/^Bildirim oluşturma$/).checked).toBe(false);
  });
});

describe("role terms", () => {
  it.each([
    ["İç Denetçi (Gece)", "IC_DENETCI_GECE"],
    ["2. vardiya ışığı", "VARDIYA_ISIGI"],
    ["  ", ""],
  ])("turns %j into the code %j", (name, code) => expect(codeFrom(name)).toBe(code));

  it("puts the audit log with administration and unknown kinds last", () => {
    const groups = grouped([{ code: "other.use" }, ...permissions]);
    expect(groups.map(({ group }) => group)).toEqual(["report", "workorder", "admin", "other"]);
    expect(groups[2]!.permissions.map(({ code }) => code)).toEqual(["admin.users", "audit.read"]);
  });
});
