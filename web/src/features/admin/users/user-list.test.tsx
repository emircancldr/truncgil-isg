import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { UserList } from "./user-list";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), search: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/yonetim/kullanicilar",
  useSearchParams: () => navigation.search,
}));

const api = vi.hoisted(() => ({ searchUsers: vi.fn(), listRoles: vi.fn(), listUnits: vi.fn() }));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  useSearchUsers: (params: unknown) => api.searchUsers(params),
  useListRoles: () => api.listRoles(),
  useListUnits: () => api.listUnits(),
}));

const UNIT = "0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77";
const users = [
  {
    id: "u1",
    employeeNo: "1001",
    fullName: "Ayşe Yılmaz",
    email: "ayse@example.com",
    jobTitle: "İSG uzmanı",
    status: "ACTIVE",
    lastLoginAt: "2026-12-11T08:30:00Z",
  },
  {
    id: "u2",
    employeeNo: "1002",
    fullName: "Can Demir",
    status: "LOCKED",
    mustChangePassword: true,
  },
];

const answer = (content: unknown[], totalElements = content.length) => ({
  data: { data: { content, totalElements, totalPages: Math.ceil(totalElements / 20) } },
  isPending: false,
  isError: false,
});
const list = (data: unknown[]) => ({ data: { data }, isError: false });
const lastUrl = () => navigation.replace.mock.lastCall?.[0];

beforeEach(() => {
  navigation.search = new URLSearchParams();
  api.searchUsers.mockReturnValue(answer(users));
  api.listRoles.mockReturnValue(
    list([{ id: "r1", code: "UNIT_MANAGER", name: "Birim sorumlusu" }]),
  );
  api.listUnits.mockReturnValue(list([{ id: UNIT, name: "Elektrik" }]));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("UserList", () => {
  it("shows accounts with their state and last login", () => {
    renderWithApp(<UserList />);

    expect(screen.getByText("2 kullanıcı")).toBeDefined();
    const [, first, second] = screen.getAllByRole("row");
    expect(within(first!).getByText("Ayşe Yılmaz")).toBeDefined();
    expect(within(first!).getByText("Etkin")).toBeDefined();
    expect(within(first!).getByText(/11 Ara 2026/)).toBeDefined();
    expect(within(second!).getByText("Kilitli")).toBeDefined();
    expect(within(second!).getByText("Hiç girmedi")).toBeDefined();
    expect(within(second!).getByRole("img", { name: "İlk şifresini değiştirmedi" })).toBeDefined();
  });

  it("puts filters in the URL and goes back to the first page", () => {
    navigation.search = new URLSearchParams("sayfa=4");
    renderWithApp(<UserList />);

    fireEvent.change(screen.getByLabelText("Durum"), { target: { value: "INACTIVE" } });
    expect(lastUrl()).toBe("/yonetim/kullanicilar?durum=INACTIVE");
    fireEvent.change(screen.getByLabelText("Rol"), { target: { value: "UNIT_MANAGER" } });
    expect(lastUrl()).toBe("/yonetim/kullanicilar?rol=UNIT_MANAGER");
    fireEvent.change(screen.getByLabelText("Birim"), { target: { value: UNIT } });
    expect(lastUrl()).toBe(`/yonetim/kullanicilar?birim=${UNIT}`);
  });

  it("searches once the user stops typing", () => {
    vi.useFakeTimers();
    renderWithApp(<UserList />);

    const box = screen.getByLabelText("Kullanıcı ara");
    fireEvent.change(box, { target: { value: "ay" } });
    fireEvent.change(box, { target: { value: "ayse" } });
    expect(navigation.replace).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(navigation.replace).toHaveBeenCalledTimes(1);
    expect(lastUrl()).toBe("/yonetim/kullanicilar?ara=ayse");
  });

  it("sorts by a column and turns the order around on the second click", () => {
    renderWithApp(<UserList />);
    const nameHeader = screen.getByRole("columnheader", { name: "Ad soyad" });
    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");

    fireEvent.click(screen.getByRole("button", { name: "Son giriş" }));
    expect(lastUrl()).toBe("/yonetim/kullanicilar?sira=giris");
    fireEvent.click(screen.getByRole("button", { name: "Ad soyad" }));
    expect(lastUrl()).toBe("/yonetim/kullanicilar?sira=-ad");
  });

  it("pages through long lists and keeps the filters", () => {
    navigation.search = new URLSearchParams("durum=ACTIVE");
    api.searchUsers.mockReturnValue(answer(users, 41));
    renderWithApp(<UserList />);

    expect(screen.getByText("Sayfa 1 / 3")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Sonraki sayfa" }));
    expect(lastUrl()).toBe("/yonetim/kullanicilar?durum=ACTIVE&sayfa=2");
  });

  it("leaves out filters the administrator may not read, and explains empty and failed lists", () => {
    api.listRoles.mockReturnValue({ isError: true });
    api.searchUsers.mockReturnValue(answer([]));
    const { unmount } = renderWithApp(<UserList />);
    expect(screen.queryByLabelText("Rol")).toBeNull();
    expect(screen.getByText("Bu filtrelere uyan kullanıcı yok.")).toBeDefined();
    unmount();

    api.searchUsers.mockReturnValue({ isPending: false, isError: true });
    renderWithApp(<UserList />);
    expect(screen.getByRole("alert").textContent).toBe("Kullanıcılar yüklenemedi.");
  });
});
