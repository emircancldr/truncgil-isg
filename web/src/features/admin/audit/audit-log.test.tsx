import type { AuditLogView } from "@isg/api-client";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { AuditLog } from "./audit-log";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), search: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/yonetim/denetim-kaydi",
  useSearchParams: () => navigation.search,
}));

const api = vi.hoisted(() => ({ searchAuditLogs: vi.fn(), listRoles: vi.fn() }));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  searchAuditLogs: (params: unknown) => api.searchAuditLogs(params),
  useListRoles: () => api.listRoles(),
}));

allowDialogs();

const ADMIN = "0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77";
const USER = "5f2b7a10-1c2d-4e3f-8a9b-0c1d2e3f4a5b";
const entries: AuditLogView[] = [
  {
    id: 12,
    actorId: ADMIN,
    actorName: "Sistem Yöneticisi",
    action: "USER_ROLES_CHANGED",
    entityType: "USER",
    entityId: USER,
    entityName: "Can Demir",
    before: { fullName: "Can Demir", roles: ["EMPLOYEE"], version: 1 },
    after: { fullName: "Can Demir", roles: ["EMPLOYEE", "VARDIYA"], version: 2 },
    ipAddress: "10.0.0.5",
    occurredAt: "2026-12-14T08:30:00Z",
  },
  {
    id: 11,
    action: "SETTING_CHANGED",
    entityType: "SYSTEM_SETTING",
    entityId: "notification.email.enabled",
    before: { key: "notification.email.enabled", value: false },
    after: { key: "notification.email.enabled", value: true },
    occurredAt: "2026-12-13T08:30:00Z",
  },
];
const answer = (items: AuditLogView[], nextCursor?: string) =>
  Promise.resolve({ data: { items, nextCursor } });
const lastUrl = () => navigation.replace.mock.lastCall?.[0];

beforeEach(() => {
  navigation.search = new URLSearchParams();
  api.searchAuditLogs.mockImplementation(() => answer(entries));
  api.listRoles.mockReturnValue({ data: { data: [{ code: "VARDIYA", name: "Vardiya amiri" }] } });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AuditLog", () => {
  it("says in words who did what to which record", async () => {
    renderWithApp(<AuditLog />);

    await screen.findByRole("button", { name: "Rolleri değişti" });
    const [, first, second] = screen.getAllByRole("row");
    expect(within(first!).getAllByText("Can Demir")).not.toHaveLength(0);
    expect(within(first!).getAllByText("Sistem Yöneticisi")).not.toHaveLength(0);
    expect(within(second!).getAllByText("Sistem")).not.toHaveLength(0);
    expect(within(second!).getAllByText("E-posta bildirimleri")).not.toHaveLength(0);
  });

  it("shows only what changed, and leads to the record's history", async () => {
    renderWithApp(<AuditLog />);

    fireEvent.click(await screen.findByRole("button", { name: "Rolleri değişti" }));
    const changes = screen.getByRole("table", { name: "Değişiklikler" });
    const rows = within(changes).getAllByRole("row");
    expect(rows).toHaveLength(2);
    expect(rows[1]!.textContent).toBe("RollerÇalışanÇalışan, Vardiya amiri");

    fireEvent.click(screen.getByRole("button", { name: "Bu kaydın geçmişi" }));
    expect(lastUrl()).toBe(`/yonetim/denetim-kaydi?tur=USER&kayit=${USER}`);
  });

  it("keeps the filters in the URL and drops an action the new type does not have", async () => {
    navigation.search = new URLSearchParams(`islem=USER_CREATED&kisi=${ADMIN}`);
    renderWithApp(<AuditLog />);

    expect(await screen.findByText("Yapan: Sistem Yöneticisi")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Kayıt türü"), { target: { value: "ROLE" } });
    expect(lastUrl()).toBe(`/yonetim/denetim-kaydi?tur=ROLE&kisi=${ADMIN}`);
    fireEvent.click(screen.getByRole("button", { name: "Kişi filtresini kaldır" }));
    expect(lastUrl()).toBe("/yonetim/denetim-kaydi?islem=USER_CREATED");
  });

  it("loads older entries under the ones already shown", async () => {
    api.searchAuditLogs.mockImplementation(({ before }: { before?: number }) =>
      before === 12 ? answer(entries.slice(1)) : answer(entries.slice(0, 1), "12"),
    );
    renderWithApp(<AuditLog />);

    fireEvent.click(await screen.findByRole("button", { name: "Daha eski kayıtlar" }));
    expect(await screen.findByRole("button", { name: "Sistem ayarı değişti" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Rolleri değişti" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Daha eski kayıtlar" })).toBeNull();
  });

  it("explains an empty and a failed log", async () => {
    navigation.search = new URLSearchParams("tur=ROLE");
    api.searchAuditLogs.mockImplementation(() => answer([]));
    const { unmount } = renderWithApp(<AuditLog />);
    expect(await screen.findByText("Bu filtrelere uyan kayıt yok.")).toBeDefined();
    unmount();

    api.searchAuditLogs.mockImplementation(() => Promise.reject(new Error("down")));
    renderWithApp(<AuditLog />);
    expect((await screen.findByRole("alert")).textContent).toContain("Denetim kaydı yüklenemedi");
  });
});
