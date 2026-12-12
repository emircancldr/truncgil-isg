import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STREAM_URL, useNotificationStream } from "./use-notification-stream";

class FakeEventSource {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;
  static all: FakeEventSource[] = [];
  readyState = FakeEventSource.OPEN;
  onerror: (() => void) | null = null;
  closed = false;
  private listeners = new Map<string, ((e: MessageEvent) => void)[]>();
  constructor(readonly url: string) {
    FakeEventSource.all.push(this);
  }
  addEventListener(type: string, listener: (e: MessageEvent) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  emit(type: string, data: unknown) {
    const event = new MessageEvent(type, { data: JSON.stringify(data) });
    this.listeners.get(type)?.forEach((l) => l(event));
  }
  fail() {
    this.readyState = FakeEventSource.CLOSED;
    this.onerror?.();
  }
  close() {
    this.closed = true;
  }
}

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  vi.useFakeTimers();
  FakeEventSource.all = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  client = new QueryClient();
  vi.spyOn(client, "invalidateQueries");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const keysReloaded = () =>
  vi.mocked(client.invalidateQueries).mock.calls.map(([filters]) => filters?.queryKey);

describe("useNotificationStream", () => {
  it("reloads the badge when ready and the record a notification is about", () => {
    const seen = vi.fn();
    renderHook(() => useNotificationStream(seen), { wrapper });
    const source = FakeEventSource.all[0];
    expect(source.url).toBe(STREAM_URL);

    act(() => source.emit("ready", { unreadCount: 2 }));
    expect(keysReloaded()).toContainEqual(["/api/v1/me/notifications/unread-count"]);

    act(() =>
      source.emit("notification", { id: "n1", type: "WORK_ORDER_ASSIGNED", workOrderId: "w1" }),
    );
    expect(keysReloaded()).toContainEqual(["/api/v1/work-orders/w1"]);
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ id: "n1" }));
  });

  it("reconnects after a refused connection, waiting longer each time", () => {
    renderHook(() => useNotificationStream(), { wrapper });

    act(() => FakeEventSource.all[0].fail());
    act(() => vi.advanceTimersByTime(1_999));
    expect(FakeEventSource.all).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.all).toHaveLength(2);

    act(() => FakeEventSource.all[1].fail());
    act(() => vi.advanceTimersByTime(3_999));
    expect(FakeEventSource.all).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.all).toHaveLength(3);
  });

  it("closes the stream when the user leaves the signed-in pages", () => {
    const { unmount } = renderHook(() => useNotificationStream(), { wrapper });

    unmount();

    expect(FakeEventSource.all[0].closed).toBe(true);
  });
});
