import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { UserList } from "./user-list";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), search: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/yonetim/kullanicilar",
  useSearchParams: () => navigation.search,
}));

const UNIT = "0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77";
const api = vi.hoisted(() => ({
  getUser: vi.fn(),
  createUser: vi.fn(),
  activateUser: vi.fn(),
  deactivateUser: vi.fn(),
  resetUserPassword: vi.fn(),
  bulkAssignUsers: vi.fn(),
  updateUser: vi.fn(),
  removeUserMembership: vi.fn(),
}));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
  useGetUser: (id: string) => api.getUser(id),
  useSearchUsers: () => ({
    data: {
      data: {
        content: [
          { id: "u1", employeeNo: "1001", fullName: "Ayşe Yılmaz", status: "ACTIVE" },
          { id: "u2", employeeNo: "1002", fullName: "Can Demir", status: "LOCKED" },
        ],
        totalElements: 41,
        totalPages: 3,
      },
    },
  }),
  useListRoles: () => ({
    data: {
      data: [
        { code: "EMPLOYEE", name: "Çalışan" },
        { code: "UNIT_MANAGER", name: "Birim sorumlusu" },
        { code: "OHS_SPECIALIST", name: "İSG uzmanı" },
        { code: "EXECUTIVE", name: "Üst yönetim" },
      ],
    },
  }),
  useListUnits: () => ({
    data: {
      data: [
        { id: UNIT, name: "Elektrik", active: true },
        { id: "old", name: "Eski birim", active: false },
      ],
    },
  }),
}));

const dialog = () => within(screen.getByRole("dialog"));
const press = (name: string | RegExp) => fireEvent.click(dialog().getByRole("button", { name }));
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });
const open = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name: `${name} ayrıntılarını aç` }));
const detail = (over: object) => ({
  data: {
    data: {
      id: "u1",
      employeeNo: "1001",
      fullName: "Ayşe Yılmaz",
      status: "ACTIVE",
      roles: ["EMPLOYEE", "OHS_SPECIALIST"],
      units: [{ unitId: UNIT, unitName: "Elektrik", memberRole: "MANAGER", title: "Şef" }],
      version: 4,
      ...over,
    },
  },
});

allowDialogs();
beforeEach(() => {
  navigation.search = new URLSearchParams();
  api.getUser.mockReturnValue(detail({}));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("creating a user", () => {
  const start = () => {
    renderWithApp(<UserList />);
    fireEvent.click(screen.getByRole("button", { name: "Yeni kullanıcı" }));
  };

  it("checks the fields before sending", () => {
    start();
    type("Sicil no", "10 01");
    type(/E-posta/, "ayse");
    press("Oluştur");

    expect(dialog().getByText("Geçerli bir sicil no yazın.")).toBeDefined();
    expect(dialog().getByText("Ad soyad yazın.")).toBeDefined();
    expect(dialog().getByText("Geçerli bir e-posta yazın.")).toBeDefined();
    expect(api.createUser).not.toHaveBeenCalled();
  });

  it("offers only roles granted directly and shows the temporary password once", async () => {
    api.createUser.mockResolvedValue({
      data: { user: { fullName: "Zeynep Demir" }, temporaryPassword: "Gecici-1234" },
    });
    start();
    expect(dialog().queryByLabelText("Birim sorumlusu")).toBeNull();
    expect(dialog().queryByLabelText("Çalışan")).toBeNull();
    type("Sicil no", " 1003 ");
    type("Ad soyad", "Zeynep Demir");
    fireEvent.click(dialog().getByLabelText("İSG uzmanı"));
    press("Oluştur");

    expect((await screen.findByLabelText("Geçici şifre")).textContent).toBe("Gecici-1234");
    expect(api.createUser).toHaveBeenCalledWith({
      employeeNo: "1003",
      fullName: "Zeynep Demir",
      email: undefined,
      phone: undefined,
      jobTitle: undefined,
      roles: ["OHS_SPECIALIST"],
    });
  });

  it("says when the employee number is taken and keeps the form", async () => {
    api.createUser.mockRejectedValue(new ApiError(409, { code: "EMPLOYEE_NO_ALREADY_USED" }));
    start();
    type("Sicil no", "1001");
    type("Ad soyad", "Zeynep Demir");
    press("Oluştur");

    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Bu sicil no başka bir kullanıcıda kayıtlı.",
    );
    expect((dialog().getByLabelText("Ad soyad") as HTMLInputElement).value).toBe("Zeynep Demir");
  });
});

describe("one user", () => {
  it("shows roles and units, and deactivates only after a confirmation", async () => {
    api.deactivateUser.mockResolvedValue({});
    renderWithApp(<UserList />);
    open("Ayşe Yılmaz");

    expect(dialog().getByText("Çalışan, İSG uzmanı")).toBeDefined();
    expect(dialog().getByText(/Sorumlu, Şef/)).toBeDefined();
    press("Pasife al");
    expect(api.deactivateUser).not.toHaveBeenCalled();
    press("Evet, pasife al");
    await waitFor(() =>
      expect(api.deactivateUser).toHaveBeenCalledWith("u1", { headers: { "If-Match": '"4"' } }),
    );
  });

  it("resets the password and shows the new one", async () => {
    api.resetUserPassword.mockResolvedValue({ data: { temporaryPassword: "Yeni-5678" } });
    renderWithApp(<UserList />);
    open("Ayşe Yılmaz");
    press("Şifreyi sıfırla");
    press("Evet, sıfırla");

    expect((await screen.findByLabelText("Geçici şifre")).textContent).toBe("Yeni-5678");
    expect(screen.getByText("Şifre sıfırlandı")).toBeDefined();
  });

  it("lifts a login lock and explains a refused change", async () => {
    api.getUser.mockReturnValue(detail({ status: "LOCKED" }));
    api.activateUser.mockRejectedValue(new ApiError(422, { code: "CANNOT_CHANGE_OWN_ACCESS" }));
    renderWithApp(<UserList />);
    open("Can Demir");
    press("Kilidi aç");

    expect((await dialog().findByRole("alert")).textContent).toMatch(/Kendi hesabınızı/);
  });
});

describe("editing a user", () => {
  it("saves the profile against the version on screen", async () => {
    api.getUser.mockReturnValue(detail({ email: "ayse@ornek.test", jobTitle: "Şef" }));
    api.updateUser.mockResolvedValue({});
    renderWithApp(<UserList />);
    open("Ayşe Yılmaz");
    press("Düzenle");
    expect(dialog().queryByLabelText("Sicil no")).toBeNull();
    type("Ad soyad", " ");
    press("Kaydet");
    expect(dialog().getByText("Ad soyad yazın.")).toBeDefined();
    expect(api.updateUser).not.toHaveBeenCalled();

    type("Ad soyad", "Ayşe Kaya ");
    type(/E-posta/, "");
    press("Kaydet");
    await waitFor(() =>
      expect(api.updateUser).toHaveBeenCalledWith(
        "u1",
        { fullName: "Ayşe Kaya", email: undefined, phone: undefined, jobTitle: "Şef" },
        { headers: { "If-Match": '"4"' } },
      ),
    );
    expect(await dialog().findByRole("button", { name: "Düzenle" })).toBeDefined();
  });

  it("keeps what was typed when someone else changed the user meanwhile", async () => {
    api.updateUser.mockRejectedValue(new ApiError(409, { code: "VERSION_CONFLICT" }));
    renderWithApp(<UserList />);
    open("Ayşe Yılmaz");
    press("Düzenle");
    type("Ad soyad", "Ayşe Kaya");
    press("Kaydet");

    expect(await dialog().findByRole("alert")).toBeDefined();
    expect((dialog().getByLabelText("Ad soyad") as HTMLInputElement).value).toBe("Ayşe Kaya");
  });

  it("removes a unit membership only after a confirmation", async () => {
    api.removeUserMembership.mockResolvedValue({});
    renderWithApp(<UserList />);
    open("Ayşe Yılmaz");
    press("Elektrik biriminden çıkar");
    expect(api.removeUserMembership).not.toHaveBeenCalled();
    press("Evet, birimden çıkar");
    await waitFor(() => expect(api.removeUserMembership).toHaveBeenCalledWith("u1", UNIT));
  });
});

describe("bulk assignment", () => {
  const start = () => fireEvent.click(screen.getByRole("button", { name: "Rol ve birim ata" }));

  it("gives the picked users a role and a unit", async () => {
    api.bulkAssignUsers.mockResolvedValue({ data: { affectedUsers: 1 } });
    renderWithApp(<UserList />);
    fireEvent.click(screen.getByLabelText("Can Demir kullanıcısını seç"));
    expect(screen.getByText("1 kullanıcı seçildi")).toBeDefined();
    start();

    press("Uygula");
    expect(dialog().getByRole("alert").textContent).toBe("En az bir rol ya da birim seçin.");
    expect(api.bulkAssignUsers).not.toHaveBeenCalled();

    fireEvent.click(
      within(dialog().getByRole("group", { name: "Verilecek roller" })).getByLabelText(
        "Üst yönetim",
      ),
    );
    expect(dialog().queryByRole("option", { name: "Eski birim" })).toBeNull();
    type("Birim", UNIT);
    type("Birimdeki görevi", "MANAGER");
    press("Uygula");

    await waitFor(() =>
      expect(api.bulkAssignUsers).toHaveBeenCalledWith({
        userIds: ["u2"],
        addRoles: ["EXECUTIVE"],
        removeRoles: [],
        unit: { unitId: UNIT, memberRole: "MANAGER", title: undefined },
      }),
    );
    expect(await screen.findByText("1 kullanıcı güncellendi.")).toBeDefined();
    expect(screen.queryByText(/kullanıcı seçildi/)).toBeNull();
  });

  it("sends the filter instead of ids when everyone it matches is picked", async () => {
    navigation.search = new URLSearchParams("durum=ACTIVE&ara=a");
    api.bulkAssignUsers.mockResolvedValue({ data: { affectedUsers: 41 } });
    renderWithApp(<UserList />);
    fireEvent.click(screen.getByLabelText("Sayfadaki herkesi seç"));
    expect(screen.getByText("2 kullanıcı seçildi")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /41 kullanıcının hepsini seç/ }));
    start();
    fireEvent.click(
      within(dialog().getByRole("group", { name: "Kaldırılacak roller" })).getByLabelText(
        "İSG uzmanı",
      ),
    );
    press("Uygula");

    await waitFor(() =>
      expect(api.bulkAssignUsers).toHaveBeenCalledWith(
        expect.objectContaining({
          filter: { q: "a", status: "ACTIVE", roleCode: undefined, unitId: undefined },
          removeRoles: ["OHS_SPECIALIST"],
        }),
      ),
    );
    expect(api.bulkAssignUsers.mock.lastCall?.[0]).not.toHaveProperty("userIds");
  });

  it("drops the selection when the filter changes", () => {
    renderWithApp(<UserList />);
    fireEvent.click(screen.getByLabelText("Sayfadaki herkesi seç"));
    fireEvent.change(screen.getByLabelText("Durum"), { target: { value: "INACTIVE" } });
    expect(screen.queryByText(/kullanıcı seçildi/)).toBeNull();
  });
});
