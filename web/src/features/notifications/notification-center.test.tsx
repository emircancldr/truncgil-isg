import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { NotificationCenter } from "./notification-center";

const api = vi.hoisted(() => ({
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetMe: () => loaded({ id: "me", permissions: ["workorder.work"] }),
    useGetUnreadNotificationCount: () => loaded({ count: 1 }),
    listNotifications: api.listNotifications,
    markNotificationRead: api.markNotificationRead,
    markAllNotificationsRead: api.markAllNotificationsRead,
  };
});

const assigned = {
  id: "n1",
  type: "WORK_ORDER_ASSIGNED",
  title: "Size iş atandı: IE-2026-000130",
  body: "Yangın dolabı kapağı",
  workOrderId: "w1",
  createdAt: "2026-12-12T08:00:00Z",
};
const old = {
  id: "n0",
  type: "COMMENT_ADDED",
  title: "Yeni yorum: IE-2026-000129",
  workOrderId: "w0",
  createdAt: "2026-12-11T08:00:00Z",
  readAt: "2026-12-11T09:00:00Z",
};

beforeEach(() => {
  api.listNotifications.mockImplementation(async (params: { before?: string }) => ({
    data: params.before ? { items: [old] } : { items: [assigned], nextCursor: "n1" },
  }));
  api.markNotificationRead.mockResolvedValue({});
  api.markAllNotificationsRead.mockResolvedValue({ data: { updated: 1 } });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("NotificationCenter", () => {
  it("lists notifications newest first and loads older ones on demand", async () => {
    renderWithApp(<NotificationCenter />);

    const link = await screen.findByRole("link", { name: /Size iş atandı/ });
    expect(link.getAttribute("href")).toBe("/gorevlerim/w1");
    expect(link.textContent).toMatch(/Okunmadı/);
    expect(screen.getByText("1 okunmamış bildirim")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Daha fazla" }));

    const older = await screen.findByRole("link", { name: /Yeni yorum/ });
    expect(older.textContent).not.toMatch(/Okunmadı/);
    expect(api.listNotifications).toHaveBeenLastCalledWith(
      { unread: false, before: "n1", limit: 20 },
      expect.anything(),
    );
  });

  it("marks a notification read when it is opened", async () => {
    renderWithApp(<NotificationCenter />);

    fireEvent.click(await screen.findByRole("link", { name: /Size iş atandı/ }));

    await waitFor(() => expect(api.markNotificationRead).toHaveBeenCalledWith("n1"));
  });

  it("shows only unread ones and marks all read", async () => {
    renderWithApp(<NotificationCenter />);
    await screen.findByRole("link", { name: /Size iş atandı/ });

    fireEvent.click(screen.getByRole("radio", { name: "Okunmamış" }));
    await waitFor(() =>
      expect(api.listNotifications).toHaveBeenLastCalledWith(
        { unread: true, before: undefined, limit: 20 },
        expect.anything(),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Tümünü okundu işaretle" }));
    await waitFor(() => expect(api.markAllNotificationsRead).toHaveBeenCalled());
  });
});
